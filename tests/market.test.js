import { describe, expect, it } from 'bun:test'
import { initProductos } from '../src/data/productos.js'
import { DEMO_USERS, MARKET_COMPANIES } from '../src/market/companies.js'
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
import {
  addToCart,
  confirmTestOrder,
  groupCartByProvider,
  removeFromCart,
  TEST_ORDER_NOTICE,
  updateCartQty,
} from '../src/market/cartService.js'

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
    expect(matrixCem.rows.length).toBe(4)
    expect(matrixCem.rows[0].normalizedPriceMinor).toBeLessThanOrEqual(matrixCem.rows[1].normalizedPriceMinor)

    const matrixLabor = buildComparisonMatrix({
      offers: INITIAL_MARKET_OFFERS,
      companies: MARKET_COMPANIES,
      organizationId: DEFAULT_ORG_ID,
      resourceKey: 'MO-ALB-OFI',
    })
    expect(matrixLabor.allComparable).toBe(true)
    expect(matrixLabor.comparableUnit).toBe('H')
    expect(matrixLabor.rows).toHaveLength(3)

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

  it('7. Carrito funcional: agrega productos/servicios, consolida líneas, agrupa por proveedor y calcula totales', () => {
    const cemento = INITIAL_MARKET_OFFERS.find(o => o.id === 'OFR-001') // EMP-01, 1.180.000
    const hierro = INITIAL_MARKET_OFFERS.find(o => o.id === 'OFR-004')  // EMP-02, 1.940.000
    const labor = INITIAL_MARKET_OFFERS.find(o => o.id === 'OFR-026')   // EMP-06, 780.000 (Mano de Obra)

    let cart = []
    cart = addToCart({ cart, offer: cemento, qty: 2, companyName: 'Corralón Norte S.A. (Prueba)' })
    // Volver a agregar cemento debe consolidar la línea (qty = 5), no duplicarla
    cart = addToCart({ cart, offer: cemento, qty: 3, companyName: 'Corralón Norte S.A. (Prueba)' })
    expect(cart).toHaveLength(1)
    expect(cart[0].qty).toBe(5)

    cart = addToCart({ cart, offer: hierro, qty: 2, companyName: 'Hierros & Estructuras del Sur (Prueba)' })
    cart = addToCart({ cart, offer: labor, qty: 4, companyName: 'Constructora & Oficios Red (Prueba)' })
    expect(cart).toHaveLength(3)

    // Actualizar cantidad y validar rechazo de cantidades <= 0
    cart = updateCartQty({ cart, offerId: hierro.id, qty: 3 })
    expect(() => updateCartQty({ cart, offerId: hierro.id, qty: 0 })).toThrow()

    const grouped = groupCartByProvider({ cart, companies: MARKET_COMPANIES })
    expect(grouped.groups).toHaveLength(3)
    expect(grouped.totalItems).toBe(5 + 3 + 4)
    // 5*1180000 + 3*1940000 + 4*780000 = 5900000 + 5820000 + 3120000 = 14840000
    expect(grouped.totalsByCurrency.ARS).toBe(14840000)

    // Quitar una línea
    cart = removeFromCart({ cart, offerId: labor.id })
    expect(cart).toHaveLength(2)
  })

  it('8. Confirmación de pedido de prueba: genera ID único, aviso sin pago/envío y snapshot inmutable', () => {
    const cemento = INITIAL_MARKET_OFFERS.find(o => o.id === 'OFR-001')
    const hierro = INITIAL_MARKET_OFFERS.find(o => o.id === 'OFR-004')

    let cart = addToCart({ cart: [], offer: cemento, qty: 2 })
    cart = addToCart({ cart, offer: hierro, qty: 1 })

    const { order, orders } = confirmTestOrder({
      cart,
      companies: MARKET_COMPANIES,
      buyer: { nombre: 'Estudio Prueba SA', email: 'estudio@prueba.local' },
      existingOrders: [],
      nowIso: '2026-12-02T16:20:00Z',
    })

    expect(order.id).toMatch(/^PED-MKT-00001-/)
    expect(order.isTestOrder).toBe(true)
    expect(order.notice).toBe(TEST_ORDER_NOTICE)
    expect(order.providerGroups).toHaveLength(2)
    expect(order.totalsByCurrency.ARS).toBe(2 * 1180000 + 1940000)
    expect(orders).toHaveLength(1)

    // Modificar la oferta original después de confirmar NO altera el snapshot del pedido
    const updated = upsertCompanyOffer({
      offers: INITIAL_MARKET_OFFERS,
      activeCompanyId: 'EMP-01',
      organizationId: DEFAULT_ORG_ID,
      input: { ...cemento, priceMinor: 2500000 },
    })
    expect(updated.saved.priceMinor).toBe(2500000)
    expect(order.providerGroups[0].lines[0].unitPriceMinor).toBe(1180000)
    expect(order.isDemo).toBe(true)
    expect(order.dataClassification).toBe('DEMO')
    expect(order.isRealQuote).toBe(false)
  })

  it('9. Usuarios DEMO, variedad de precios y marcado estricto DEMO (no real para GestObras)', () => {
    expect(DEMO_USERS).toHaveLength(6)
    expect(DEMO_USERS.every(u => u.isDemo === true && u.dataClassification === 'DEMO')).toBe(true)
    expect(MARKET_COMPANIES.every(c => c.isDemo === true && c.dataClassification === 'DEMO')).toBe(true)

    // Aislamiento usuario <-> empresa: USR-DEMO-02 no puede editar ofertas de EMP-01
    const offerEmp01 = INITIAL_MARKET_OFFERS.find(o => o.companyId === 'EMP-01')
    expect(() =>
      upsertCompanyOffer({
        offers: INITIAL_MARKET_OFFERS,
        activeCompanyId: 'EMP-01',
        actorUserId: 'USR-DEMO-02',
        organizationId: DEFAULT_ORG_ID,
        input: { ...offerEmp01, priceMinor: 999999 },
      })
    ).toThrow(/Aislamiento violado/)

    // Todas las ofertas iniciales están marcadas como DEMO y nunca como cotización real
    expect(INITIAL_MARKET_OFFERS.length).toBe(44)
    expect(INITIAL_MARKET_OFFERS.every(o => o.isDemo === true && o.dataClassification === 'DEMO' && o.isRealQuote === false)).toBe(true)

    // Variedad de precios (económico / intermedio / costoso) en recursos clave
    const cem = buildComparisonMatrix({ offers: INITIAL_MARKET_OFFERS, companies: MARKET_COMPANIES, organizationId: DEFAULT_ORG_ID, resourceKey: 'MAT-CEM-50' })
    expect(cem.rows).toHaveLength(4)
    expect(cem.rows[0].normalizedPriceMinor).toBeLessThan(cem.rows[3].normalizedPriceMinor)

    const eleLabor = buildComparisonMatrix({ offers: INITIAL_MARKET_OFFERS, companies: MARKET_COMPANIES, organizationId: DEFAULT_ORG_ID, resourceKey: 'MO-ELE-INS' })
    expect(eleLabor.rows).toHaveLength(2)
  })
})
