import { findGestMasterByCode } from './gestCatalogRef.js'
import { findDemoUserById } from './companies.js'
import { computeNormalizedUnitPriceMinor, validateMaterialConversion } from './unitConversions.js'

export const MARKET_CONTRACT_VERSION = '1.0.0'

/**
 * Valida si una oferta cumple las reglas para publicarse y su estado de homologación con Gest.
 */
export function evaluateOfferCompliance(offer) {
  const errors = []

  if (!offer.companyId) errors.push('Falta la empresa proveedora.')
  if (!offer.organizationId) errors.push('Falta organizationId.')
  if (!offer.ferreSku || !String(offer.ferreSku).trim()) errors.push('Falta SKU propio de FerrePro.')
  if (!offer.descripcion || !String(offer.descripcion).trim()) errors.push('Falta descripción comercial.')
  if (!Number.isInteger(offer.priceMinor) || offer.priceMinor <= 0) {
    errors.push('El precio debe expresarse en minor units enteros mayores a 0.')
  }
  if (!offer.currencyCode) errors.push('La moneda es obligatoria.')
  if (typeof offer.ivaIncluido !== 'boolean') errors.push('Debe indicarse explícitamente si el IVA está incluido.')
  if (!offer.condicionFiscal) errors.push('La condición fiscal es obligatoria.')

  const isLabor = offer.resourceType === 'labor' || offer.resourceType === 'subcontract'

  if (isLabor) {
    if (!offer.contractUnit) errors.push('Los servicios/mano de obra requieren unidad de contratación explícita.')
  } else {
    if (!offer.presentationLabel) errors.push('Falta la presentación comercial.')
    if (!offer.presentationUnit || !offer.gestBaseUnit) {
      errors.push('Faltan unidad de presentación o unidad base de Gest.')
    } else {
      const conv = validateMaterialConversion({
        presentationUnit: offer.presentationUnit,
        gestBaseUnit: offer.gestBaseUnit,
        conversionFactor: offer.conversionFactor,
      })
      if (!conv.valid) errors.push(conv.reason)
    }
  }

  // Regla de vinculación con ZencioGest
  let homologationStatus = 'pendiente_homologacion'
  if (offer.zencioCode) {
    const master = findGestMasterByCode(offer.zencioCode)
    if (!master) {
      errors.push(`El zencio_code '${offer.zencioCode}' no existe en el catálogo maestro de Gest.`)
      homologationStatus = 'pendiente_correccion'
    } else if (!isLabor && master.baseUnitCode !== String(offer.gestBaseUnit || '').toUpperCase()) {
      errors.push(`La unidad base (${offer.gestBaseUnit}) no coincide con Gest (${master.baseUnitCode}).`)
      homologationStatus = 'pendiente_correccion'
    } else if (errors.length === 0) {
      homologationStatus = 'homologado'
    } else {
      homologationStatus = 'pendiente_correccion'
    }
  }

  return {
    validForPublish: errors.length === 0,
    homologationStatus,
    errors,
  }
}

/**
 * Crea o actualiza una oferta respetando aislamiento estricto por empresa activa.
 */
export function upsertCompanyOffer({
  offers,
  activeCompanyId,
  actorUserId = null,
  organizationId,
  input,
  nowIso = new Date().toISOString(),
}) {
  if (!activeCompanyId) throw new Error('Empresa activa requerida.')
  if (!organizationId) throw new Error('organizationId requerido.')

  if (actorUserId) {
    const actor = findDemoUserById(actorUserId)
    if (!actor || actor.companyId !== activeCompanyId) {
      throw new Error(`Aislamiento violado: el usuario '${actorUserId}' no pertenece a la empresa '${activeCompanyId}'.`)
    }
  }

  const existing = input.id ? offers.find(o => o.id === input.id) : null
  if (existing && existing.companyId !== activeCompanyId) {
    throw new Error(`Aislamiento violado: la empresa '${activeCompanyId}' no puede modificar ofertas de '${existing.companyId}'.`)
  }
  if (existing && existing.organizationId !== organizationId) {
    throw new Error('Aislamiento de organización violado.')
  }

  const candidate = {
    ...(existing || {}),
    ...input,
    id: existing?.id || input.id || `OFR-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    organizationId,
    companyId: activeCompanyId,
    zencioCode: input.zencioCode ? String(input.zencioCode).trim().toUpperCase() : null,
    ferreSku: String(input.ferreSku || existing?.ferreSku || '').trim().toUpperCase(),
    supplierSku: input.supplierSku ? String(input.supplierSku).trim().toUpperCase() : (existing?.supplierSku || null),
    currencyCode: String(input.currencyCode || existing?.currencyCode || 'ARS').toUpperCase(),
    updatedAt: nowIso,
  }

  const compliance = evaluateOfferCompliance(candidate)

  // Si intenta publicar como homologada sin cumplir validación, bloquear y marcar pendiente
  let status = input.status || existing?.status || 'published'
  if (status === 'published' && !compliance.validForPublish) {
    throw new Error(`No se puede publicar la oferta: ${compliance.errors.join(' ')}`)
  }

  const saved = {
    ...candidate,
    status,
    homologationStatus: compliance.homologationStatus,
    isDemo: true,
    dataClassification: 'DEMO',
    isRealQuote: false,
  }

  const nextOffers = existing
    ? offers.map(o => (o.id === existing.id ? saved : o))
    : [saved, ...offers]

  return { saved, offers: nextOffers, compliance }
}

/**
 * Contrato de consulta de ofertas publicadas (FerrePro -> Consumidor Gest).
 * Filtra por organización, estado publicado y opcionalmente por zencioCode, resourceKey o companyId.
 */
export function queryPublishedOffers({
  offers,
  organizationId,
  zencioCode = null,
  resourceKey = null,
  companyId = null,
  resourceType = null,
}) {
  if (!organizationId || typeof organizationId !== 'string') {
    throw new Error('organizationId es obligatorio para consultar ofertas del Marketplace.')
  }

  return offers
    .filter(o => o.organizationId === organizationId && o.status === 'published')
    .filter(o => (!zencioCode ? true : o.zencioCode === String(zencioCode).trim().toUpperCase()))
    .filter(o => (!resourceKey ? true : o.resourceKey === resourceKey))
    .filter(o => (!companyId ? true : o.companyId === companyId))
    .filter(o => (!resourceType ? true : o.resourceType === resourceType))
    .map(o => {
      const normalizedPriceMinor = computeNormalizedUnitPriceMinor({
        priceMinor: o.priceMinor,
        conversionFactor: o.conversionFactor,
        resourceType: o.resourceType,
      })
      return {
        ...o,
        isDemo: o.isDemo !== false,
        dataClassification: o.dataClassification || 'DEMO',
        isRealQuote: false,
        normalizedPriceMinor,
        normalizedUnitCode: o.resourceType === 'material' ? o.gestBaseUnit : o.contractUnit,
      }
    })
}

/**
 * Construye la matriz comparativa multiproveedor para un mismo recurso o zencio_code.
 * Indica explícitamente si alguna oferta no es comparable por unidad/condición.
 */
export function buildComparisonMatrix({ offers, companies, organizationId, resourceKey }) {
  const published = queryPublishedOffers({ offers, organizationId, resourceKey })
  if (published.length === 0) return { resourceKey, comparableUnit: null, allComparable: true, rows: [] }

  const baseUnits = new Set(published.map(o => o.normalizedUnitCode))
  const comparableUnit = baseUnits.size === 1 ? [...baseUnits][0] : null
  const allComparable = baseUnits.size === 1

  const rows = published.map(o => {
    const company = companies.find(c => c.id === o.companyId)
    const comparable = allComparable && o.normalizedPriceMinor !== null
    return {
      offerId: o.id,
      companyId: o.companyId,
      companyName: company?.nombre || o.companyId,
      zencioCode: o.zencioCode,
      ferreSku: o.ferreSku,
      supplierSku: o.supplierSku,
      descripcion: o.descripcion,
      marca: o.marca || '-',
      resourceType: o.resourceType,
      presentationLabel: o.resourceType === 'material' ? o.presentationLabel : o.contractUnit,
      conversionFactor: o.resourceType === 'material' ? o.conversionFactor : 1,
      gestBaseUnit: o.normalizedUnitCode,
      priceMinor: o.priceMinor,
      normalizedPriceMinor: o.normalizedPriceMinor,
      currencyCode: o.currencyCode,
      ivaIncluido: o.ivaIncluido,
      condicionFiscal: o.condicionFiscal,
      homologationStatus: o.homologationStatus,
      updatedAt: o.updatedAt,
      validUntil: o.validUntil,
      comparable,
      comparabilityNote: comparable
        ? null
        : `Unidad no homogénea (${o.normalizedUnitCode}) respecto al resto de ofertas.`,
    }
  })

  rows.sort((a, b) => {
    if (a.comparable && b.comparable) return a.normalizedPriceMinor - b.normalizedPriceMinor
    return a.comparable ? -1 : 1
  })

  return { resourceKey, comparableUnit, allComparable, rows }
}

/**
 * Genera un snapshot histórico inmutable para guardar en un presupuesto/APU de Obras.
 * Futuras actualizaciones de la oferta original NO alteran este snapshot.
 */
export function createOfferSnapshot({ offer, company, selectedBy = 'Obras APU', selectedAt = new Date().toISOString() }) {
  if (!offer || offer.status !== 'published') {
    throw new Error('Solo pueden seleccionarse ofertas publicadas para generar snapshot.')
  }

  const normalizedPriceMinor = computeNormalizedUnitPriceMinor({
    priceMinor: offer.priceMinor,
    conversionFactor: offer.conversionFactor,
    resourceType: offer.resourceType,
  })

  return Object.freeze({
    snapshotVersion: MARKET_CONTRACT_VERSION,
    isDemo: offer.isDemo !== false,
    dataClassification: offer.dataClassification || 'DEMO',
    isRealQuote: false,
    offerId: offer.id,
    organizationId: offer.organizationId,
    resourceKey: offer.resourceKey,
    zencioCode: offer.zencioCode || null,
    homologationStatus: offer.homologationStatus,
    companyId: offer.companyId,
    companyName: company?.nombre || offer.companyId,
    ferreSku: offer.ferreSku,
    supplierSku: offer.supplierSku || null,
    descripcion: offer.descripcion,
    resourceType: offer.resourceType,
    presentationLabel: offer.resourceType === 'material' ? offer.presentationLabel : offer.contractUnit,
    conversionFactor: offer.resourceType === 'material' ? offer.conversionFactor : 1,
    unitCode: offer.resourceType === 'material' ? offer.gestBaseUnit : offer.contractUnit,
    priceMinor: offer.priceMinor,
    normalizedPriceMinor,
    currencyCode: offer.currencyCode,
    ivaIncluido: offer.ivaIncluido,
    condicionFiscal: offer.condicionFiscal,
    offerUpdatedAt: offer.updatedAt,
    selectedBy,
    selectedAt,
  })
}
