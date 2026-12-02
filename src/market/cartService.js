import { computeNormalizedUnitPriceMinor } from './unitConversions.js'

export const TEST_ORDER_NOTICE =
  'Pedido de prueba: no se realizó ningún pago ni se generó una factura o envío.'

/**
 * Agrega una publicación al carrito de prueba.
 * Consolida líneas duplicadas incrementando la cantidad si el `offerId` ya existe.
 */
export function addToCart({ cart = [], offer, qty = 1, companyName = null }) {
  if (!offer || offer.status !== 'published') {
    throw new Error('Solo pueden agregarse al carrito ofertas publicadas.')
  }
  const addQty = Number(qty)
  if (!Number.isFinite(addQty) || addQty <= 0 || !Number.isInteger(addQty)) {
    throw new Error('La cantidad debe ser un entero positivo mayor a cero.')
  }

  const existing = cart.find(item => item.offerId === offer.id)
  if (existing) {
    return cart.map(item =>
      item.offerId === offer.id
        ? { ...item, qty: item.qty + addQty }
        : item
    )
  }

  const unitCode = offer.resourceType === 'material' ? offer.gestBaseUnit : offer.contractUnit
  const presentationLabel =
    offer.resourceType === 'material' ? offer.presentationLabel : `Contratación por ${offer.contractUnit}`

  const line = {
    offerId: offer.id,
    organizationId: offer.organizationId,
    companyId: offer.companyId,
    companyName: companyName || offer.companyId,
    resourceKey: offer.resourceKey,
    zencioCode: offer.zencioCode || null,
    ferreSku: offer.ferreSku,
    supplierSku: offer.supplierSku || null,
    descripcion: offer.descripcion,
    marca: offer.marca || null,
    familia: offer.familia || 'General',
    resourceType: offer.resourceType,
    presentationLabel,
    unitCode,
    conversionFactor: offer.resourceType === 'material' ? offer.conversionFactor : 1,
    priceMinor: offer.priceMinor,
    normalizedPriceMinor: computeNormalizedUnitPriceMinor({
      priceMinor: offer.priceMinor,
      conversionFactor: offer.conversionFactor,
      resourceType: offer.resourceType,
    }),
    currencyCode: offer.currencyCode || 'ARS',
    ivaIncluido: Boolean(offer.ivaIncluido),
    condicionFiscal: offer.condicionFiscal,
    offerUpdatedAt: offer.updatedAt,
    foto: offer.foto || null,
    qty: addQty,
  }

  return [...cart, line]
}

/**
 * Actualiza la cantidad de una línea del carrito (si qty <= 0, lanza error; usar removeFromCart para quitar).
 */
export function updateCartQty({ cart = [], offerId, qty }) {
  const nextQty = Number(qty)
  if (!Number.isFinite(nextQty) || nextQty <= 0 || !Number.isInteger(nextQty)) {
    throw new Error('La cantidad debe ser un entero positivo mayor a cero.')
  }
  return cart.map(item =>
    item.offerId === offerId ? { ...item, qty: nextQty } : item
  )
}

/**
 * Quita una línea del carrito.
 */
export function removeFromCart({ cart = [], offerId }) {
  return cart.filter(item => item.offerId !== offerId)
}

/**
 * Agrupa líneas del carrito por proveedor/empresa y calcula subtotales y totales exactos en minor units.
 */
export function groupCartByProvider({ cart = [], companies = [] }) {
  const groupsMap = new Map()
  const totalsByCurrency = {}
  let totalItems = 0

  for (const item of cart) {
    const lineSubtotalMinor = Math.round(item.priceMinor) * item.qty
    const currency = item.currencyCode || 'ARS'
    totalItems += item.qty
    totalsByCurrency[currency] = (totalsByCurrency[currency] || 0) + lineSubtotalMinor

    if (!groupsMap.has(item.companyId)) {
      const comp = companies.find(c => c.id === item.companyId)
      groupsMap.set(item.companyId, {
        companyId: item.companyId,
        companyName: comp?.nombre || item.companyName || item.companyId,
        condicionIva: comp?.condicionIva || '',
        ciudad: comp?.ciudad || '',
        items: [],
        subtotalsByCurrency: {},
      })
    }

    const group = groupsMap.get(item.companyId)
    group.items.push({
      ...item,
      lineSubtotalMinor,
    })
    group.subtotalsByCurrency[currency] = (group.subtotalsByCurrency[currency] || 0) + lineSubtotalMinor
  }

  return {
    groups: Array.from(groupsMap.values()),
    totalItems,
    totalsByCurrency,
  }
}

/**
 * Confirma un pedido de prueba simulado a partir del carrito actual,
 * preservando la agrupación por proveedor y un snapshot inmutable de cada línea.
 */
export function confirmTestOrder({
  cart = [],
  companies = [],
  buyer = {},
  existingOrders = [],
  nowIso = new Date().toISOString(),
}) {
  if (!cart || cart.length === 0) {
    throw new Error('No se puede confirmar un pedido de prueba con el carrito vacío.')
  }

  const buyerName = String(buyer.nombre || 'Comprador de Prueba').trim()
  if (!buyerName) {
    throw new Error('El nombre del comprador de prueba es obligatorio.')
  }

  const grouped = groupCartByProvider({ cart, companies })
  const seq = existingOrders.length + 1
  const orderId = `PED-MKT-${String(seq).padStart(5, '0')}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`

  const order = Object.freeze({
    id: orderId,
    isTestOrder: true,
    isDemo: true,
    dataClassification: 'DEMO',
    isRealQuote: false,
    notice: TEST_ORDER_NOTICE,
    status: 'confirmado_prueba',
    createdAt: nowIso,
    buyer: Object.freeze({
      nombre: buyerName,
      email: String(buyer.email || 'comprador@prueba.zencio').trim(),
      notas: String(buyer.notas || '').trim(),
    }),
    totalItems: grouped.totalItems,
    totalsByCurrency: Object.freeze({ ...grouped.totalsByCurrency }),
    providerGroups: Object.freeze(
      grouped.groups.map(g =>
        Object.freeze({
          companyId: g.companyId,
          companyName: g.companyName,
          subtotalsByCurrency: Object.freeze({ ...g.subtotalsByCurrency }),
          lines: Object.freeze(
            g.items.map(it =>
              Object.freeze({
                offerId: it.offerId,
                resourceKey: it.resourceKey,
                zencioCode: it.zencioCode,
                ferreSku: it.ferreSku,
                supplierSku: it.supplierSku,
                descripcion: it.descripcion,
                marca: it.marca,
                resourceType: it.resourceType,
                presentationLabel: it.presentationLabel,
                unitCode: it.unitCode,
                conversionFactor: it.conversionFactor,
                qty: it.qty,
                unitPriceMinor: it.priceMinor,
                lineSubtotalMinor: it.lineSubtotalMinor,
                currencyCode: it.currencyCode,
                ivaIncluido: it.ivaIncluido,
                condicionFiscal: it.condicionFiscal,
                offerUpdatedAt: it.offerUpdatedAt,
              })
            )
          ),
        })
      )
    ),
  })

  return {
    order,
    orders: [order, ...existingOrders],
  }
}
