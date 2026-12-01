/**
 * Motor de unidades, dimensiones, conversiones explícitas y aritmética monetaria entera (minor units).
 * Regla: Nunca inferir factores desde descripciones de texto; validar factor > 0 y compatibilidad dimensional.
 */

export const UNIT_DIMENSIONS = {
  // Conteo / piezas / envases discretos
  UN: 'count',
  CAJA: 'count',
  BOLSA: 'count',
  BARRA: 'count',
  // Longitud
  M: 'length',
  ML: 'length',
  ROLLO: 'length',
  TIRA: 'length',
  // Superficie
  M2: 'area',
  // Volumen
  M3: 'volume',
  L: 'volume',
  BALDE: 'volume',
  // Masa
  KG: 'mass',
  // Mano de obra / contratación
  H: 'labor_time',
  JORNADA: 'labor_time',
  GL: 'lump_sum',
}

/**
 * Verifica que `factor > 0` y que la unidad de presentación sea dimensionalmente
 * compatible con la unidad base de Gest (para materiales).
 */
export function validateMaterialConversion({ presentationUnit, gestBaseUnit, conversionFactor }) {
  const factor = Number(conversionFactor)
  if (!Number.isFinite(factor) || factor <= 0) {
    return { valid: false, reason: 'El factor de conversión debe ser un número mayor que cero.' }
  }

  const pUnit = String(presentationUnit || '').trim().toUpperCase()
  const bUnit = String(gestBaseUnit || '').trim().toUpperCase()
  if (!pUnit || !bUnit) {
    return { valid: false, reason: 'La unidad comercial y la unidad base son obligatorias.' }
  }

  const dimPres = UNIT_DIMENSIONS[pUnit]
  const dimBase = UNIT_DIMENSIONS[bUnit]
  if (!dimPres || !dimBase) {
    return { valid: false, reason: `Unidad no reconocida (${pUnit} -> ${bUnit}).` }
  }

  if (dimPres !== dimBase) {
    return {
      valid: false,
      reason: `Incompatibilidad dimensional: ${pUnit} (${dimPres}) no equivale a ${bUnit} (${dimBase}).`,
    }
  }

  return { valid: true, reason: null }
}

/**
 * Convierte un importe decimal ingresado por usuario a minor units enteros (centavos).
 */
export function toMinorUnits(amountDecimal) {
  const n = Number(amountDecimal)
  if (!Number.isFinite(n)) return 0
  return Math.round(n * 100)
}

/**
 * Formatea minor units enteros a texto legible (ej. 150000 -> "$ 1.500").
 */
export function formatMinorUnits(minor, currency = 'ARS') {
  const val = Math.round(Number(minor || 0)) / 100
  const symbol = currency === 'USD' ? 'USD ' : '$ '
  return symbol + new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: val % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(val)
}

/**
 * Calcula el precio unitario normalizado en minor units enteros para la unidad base,
 * usando división entera redondeada al centavo más cercano (sin floats monetarios sueltos).
 */
export function computeNormalizedUnitPriceMinor({ priceMinor, conversionFactor, resourceType = 'material' }) {
  const price = Math.round(Number(priceMinor))
  if (!Number.isFinite(price) || price < 0) return null

  if (resourceType !== 'material') {
    // Servicios / mano de obra no aplican conversiones de materiales
    return price
  }

  const factor = Number(conversionFactor)
  if (!Number.isFinite(factor) || factor <= 0) return null

  // Escalamos el factor a entero (x10000) para operar con división entera segura
  const factorScaled = Math.round(factor * 10000)
  if (factorScaled <= 0) return null
  return Math.round((price * 10000) / factorScaled)
}
