import { describe, expect, it } from 'bun:test'
import { initProductos } from '../src/data/productos.js'
import { MARKET_COMPANIES } from '../src/market/companies.js'
import { getGestCatalogReference, OBRA_RESOURCES_REFERENCE } from '../src/market/gestCatalogRef.js'
import { INITIAL_MARKET_OFFERS, DEFAULT_ORG_ID } from '../src/market/marketSeed.js'
import {
  buildComparisonMatrix,
  createOfferSnapshot,
  evaluateOfferCompliance,
  queryPublishedOffers,
  upsertCompanyOffer,
} from '../src/market/marketService.js'
import { computeNormalizedUnitPriceMinor, validateMaterialConversion } from '../src/market/unitConversions.js'

describe('Etapa 2 — MVP Marketplace FerrePro adaptado a ZencioGest', () => {
  it('1. Conserva los SKU originales de FerrePro sin eliminar ni renumerar', () => {
    const productos = initProductos
    expect(productos).toHaveLength(25)
    expect(productos[0].sku).toBe('HER-00001')
    expect(productos.some(p => p.sku === 'FIJ-00001')).toBe(true)
    expect(productos.some(p => p.sku === 'ELE-00001')).toBe(true)
    expect(productos.some(p => p.sku === 'PLO-00001')).toBe(true)
  })

  it('2. Vincula zencio_code confirmados de Gest y deja los no catalogados como pendiente_homologacion', () => {
    const ref = getGestCatalogReference({ organizationId: DEFAULT_ORG_ID })
    expect(ref.items.map(i => i.zencioCode)).toEqual(['ZEN-CEM-001', 'ZEN-HIE-012'])

    const cementoOffers = INITIAL_MARKET_OFFERS.filter(o => o.zencioCode === 'ZEN-CEM-001')
    expect(cementoOffers.length).toBeGreaterThanOrEqual(2)
    expect(cementoOffers.every(o => o.homologationStatus === 'homologado')).toBe(true)

    const ladrilloOffer = INITIAL_MARKET_OFFERS.find(o => o.resourceKey === 'MAT-LAD-18')
    expect(ladrilloOffer.zencioCode).toBeNull()
    expect(ladrilloOffer.homologationStatus).toBe('pendiente_homologacion')

    // Rechaza inventar un zencio_code inexistente en Gest
    expect(() =>
      upsertCompanyOffer({
        offers: INITIAL_MARKET_OFFERS,
        activeCompanyId: 'EMP-01',
        organizationId: DEFAULT_ORG_ID,
        input: {
          resourceKey: 'MAT-LAD-18',
          zencioCode: 'ZEN-INVENTADO-999',
          ferreSku: 'MAT-00006',
          descripcion: 'Ladrillo prueba',
          resourceType: 'material',
          presentationLabel: 'Unidad',
          presentationUnit: 'UN',
          gestBaseUnit: 'UN',
          conversionFactor: 1,
          priceMinor: 90000,
          currencyCode: 'ARS',
          ivaIncluido: true,
          condicionFiscal: 'IVA 21% incluido',
          status: 'published',
        },
      })
    ).toThrow()
  })

  it('3. Verifica las 5 conversiones de presentación del apartado 3.5 y bloquea conversiones inválidas', () => {
    const casos = [
      { id: 'OFR-019', factor: 100, unit: 'M', expectedNorm: 92000 },   // Rollo 100m ($92.000 -> $920/m)
      { id: 'OFR-021', factor: 4, unit: 'M', expectedNorm: 280000 },    // Tira 4m ($11.200 -> $2.800/m)
      { id: 'OFR-022', factor: 1000, unit: 'UN', expectedNorm: 2450 },  // Caja 1000 ($24.500 -> $24,50/u)
      { id: 'OFR-023', factor: 20, unit: 'L', expectedNorm: 710000 },   // Lata 20L ($142.000 -> $7.100/L)
      { id: 'OFR-025', factor: 1, unit: 'UN', expectedNorm: 7200000 },  // Herramienta 1 UN ($72.000)
    ]

    for (const c of casos) {
      const offer = INITIAL_MARKET_OFFERS.find(o => o.id === c.id)
      expect(offer).toBeDefined()
      expect(offer.conversionFactor).toBe(c.factor)
      expect(offer.gestBaseUnit).toBe(c.unit)
      const norm = computeNormalizedUnitPriceMinor({
        priceMinor: offer.priceMinor,
        conversionFactor: offer.conversionFactor,
        resourceType: offer.resourceType,
      })
      expect(norm).toBe(c.expectedNorm)
    }

    expect(validateMaterialConversion({ presentationUnit: 'ROLLO', gestBaseUnit: 'L', conversionFactor: 100 }).valid).toBe(false)
    expect(validateMaterialConversion({ presentationUnit: 'ROLLO', gestBaseUnit: 'M', conversionFactor: 0 }).valid).toBe(false)
  })

  it('4. Seis empresas independientes con aislamiento estricto de edición y organización', () => {
    expect(MARKET_COMPANIES).toHaveLength(6)
    expect(MARKET_COMPANIES.every(c => c.esPrueba === true)).toBe(true)

    // EMP-02 no puede editar una oferta de EMP-01
    const offerEmp01 = INITIAL_MARKET_OFFERS.find(o => o.companyId === 'EMP-01')
    expect(() =>
      upsertCompanyOffer({
        offers: INITIAL_MARKET_OFFERS,
        activeCompanyId: 'EMP-02',
        organizationId: DEFAULT_ORG_ID,
        input: { ...offerEmp01, priceMinor: 100000 },
      })
    ).toThrow(/Aislamiento violado/)

    // Otra organización no recibe ofertas de DEFAULT_ORG_ID
    const otherOrgOffers = queryPublishedOffers({
      offers: INITIAL_MARKET_OFFERS,
      organizationId: 'ORG-OTRA',
    })
    expect(otherOrgOffers).toHaveLength(0)
  })

  it('5. Matriz comparativa multiproveedor y mano de obra con unidades explícitas', () => {
    const matrixCem = buildComparisonMatrix({
      offers: INITIAL_MARKET_OFFERS,
      companies: MARKET_COMPANIES,
      organizationId: DEFAULT_ORG_ID,
      resourceKey: 'MAT-CEM-50',
    })
    expect(matrixCem.allComparable).toBe(true)
    expect(matrixCem.rows.length).toBe(3)
    expect(matrixCem.rows[0].normalizedPriceMinor).toBeLessThanOrEqual(matrixCem.rows[1].normalizedPriceMinor)

    const matrixLabor = buildComparisonMatrix({
      offers: INITIAL_MARKET_OFFERS,
      companies: MARKET_COMPANIES,
      organizationId: DEFAULT_ORG_ID,
      resourceKey: 'MO-ALB-OFI',
    })
    expect(matrixLabor.allComparable).toBe(true)
    expect(matrixLabor.comparableUnit).toBe('H')
    expect(matrixLabor.rows).toHaveLength(2)

    // Cobertura mínima de recursos de Obras
    expect(OBRA_RESOURCES_REFERENCE.some(r => r.resourceType === 'labor')).toBe(true)
    expect(OBRA_RESOURCES_REFERENCE.some(r => r.resourceType === 'material')).toBe(true)
  })

  it('6. Actualización de precio, pausa/publicación y snapshot inmutable para APU', () => {
    const offer = INITIAL_MARKET_OFFERS.find(o => o.id === 'OFR-001')
    const company = MARKET_COMPANIES.find(c => c.id === offer.companyId)

    const snapshot = createOfferSnapshot({ offer, company, selectedBy: 'Test APU' })
    expect(snapshot.priceMinor).toBe(1180000)
    expect(snapshot.zencioCode).toBe('ZEN-CEM-001')

    // Actualizar precio y pausar oferta original
    const updated = upsertCompanyOffer({
      offers: INITIAL_MARKET_OFFERS,
      activeCompanyId: 'EMP-01',
      organizationId: DEFAULT_ORG_ID,
      input: { ...offer, priceMinor: 1500000, status: 'paused' },
      nowIso: '2026-12-02T09:00:00Z',
    })
    expect(updated.saved.priceMinor).toBe(1500000)
    expect(updated.saved.status).toBe('paused')
    expect(updated.saved.updatedAt).toBe('2026-12-02T09:00:00Z')

    // El snapshot ya guardado NO se altera
    expect(snapshot.priceMinor).toBe(1180000)

    // Oferta pausada no aparece en consulta pública
    const pub = queryPublishedOffers({
      offers: updated.offers,
      organizationId: DEFAULT_ORG_ID,
      zencioCode: 'ZEN-CEM-001',
    })
    expect(pub.some(o => o.id === 'OFR-001')).toBe(false)
  })
})
