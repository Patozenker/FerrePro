/**
 * Contrato de lectura de referencia hacia el catálogo maestro de ZencioGest (v1).
 *
 * IMPORTANTE:
 * - ZencioGest es la única autoridad de `zencioCode` y `baseUnitCode`.
 * - Aquí solo se listan códigos comprobados existentes en ZencioGestV2Lite (`catalog_items`)
 *   y los recursos relevados de GestObras (`master-formula-v1-seeds.ts` + aberturas/mano de obra)
 *   que aún no poseen `zencioCode` en Gest (marcados como `pendiente_homologacion`).
 * - FerrePro NO inventa códigos maestros de Gest.
 */

export const GEST_CATALOG_CONTRACT_VERSION = '1.0.0'

/** Artículos con código maestro comprobado en ZencioGest (`catalog_items`). */
export const GEST_MASTER_CATALOG_ITEMS = [
  {
    zencioCode: 'ZEN-CEM-001',
    name: 'Cemento Portland Normal 50 kg',
    family: 'Aglomerantes',
    baseUnitCode: 'BOLSA',
    resourceType: 'material',
  },
  {
    zencioCode: 'ZEN-HIE-012',
    name: 'Hierro ADN 420 Ø 12mm Barra 12m',
    family: 'Aceros',
    baseUnitCode: 'BARRA',
    resourceType: 'material',
  },
]

/**
 * Catálogo canónico de recursos necesarios para presupuestar en GestObras
 * (materiales, insumos, instalaciones, aberturas, terminaciones y mano de obra).
 * Los que no existen en `GEST_MASTER_CATALOG_ITEMS` quedan con `zencioCode: null`
 * y `homologationStatus: 'pendiente_homologacion'`.
 */
export const OBRA_RESOURCES_REFERENCE = [
  // ── Aglomerantes y Áridos ──
  { resourceKey: 'MAT-CEM-50', zencioCode: 'ZEN-CEM-001', nombre: 'Cemento Portland bolsa 50 kg', familia: 'Aglomerantes', resourceType: 'material', gestBaseUnit: 'BOLSA', ferreSku: 'MAT-00001' },
  { resourceKey: 'MAT-CAL-25', zencioCode: null, nombre: 'Cal hidratada bolsa 25 kg', familia: 'Aglomerantes', resourceType: 'material', gestBaseUnit: 'BOLSA', ferreSku: 'MAT-00002' },
  { resourceKey: 'MAT-ARE-GRU', zencioCode: null, nombre: 'Arena gruesa', familia: 'Áridos y Suelos', resourceType: 'material', gestBaseUnit: 'M3', ferreSku: 'MAT-00003' },
  { resourceKey: 'MAT-ARE-FIN', zencioCode: null, nombre: 'Arena fina tamizada', familia: 'Áridos y Suelos', resourceType: 'material', gestBaseUnit: 'M3', ferreSku: 'MAT-00004' },
  { resourceKey: 'MAT-TOSCA', zencioCode: null, nombre: 'Tosca seleccionada compactada', familia: 'Áridos y Suelos', resourceType: 'material', gestBaseUnit: 'M3', ferreSku: 'MAT-00005' },

  // ── Mampostería y Hormigones ──
  { resourceKey: 'MAT-LAD-18', zencioCode: null, nombre: 'Ladrillo cerámico hueco 18x19x33', familia: 'Mampostería', resourceType: 'material', gestBaseUnit: 'UN', ferreSku: 'MAT-00006' },
  { resourceKey: 'MAT-HOR-H21', zencioCode: null, nombre: 'Hormigón elaborado H-21', familia: 'Hormigones', resourceType: 'material', gestBaseUnit: 'M3', ferreSku: 'MAT-00007' },
  { resourceKey: 'MAT-HOR-POB', zencioCode: null, nombre: 'Hormigón pobre de limpieza', familia: 'Hormigones', resourceType: 'material', gestBaseUnit: 'M3', ferreSku: 'MAT-00008' },

  // ── Aceros, Mallas y Losas ──
  { resourceKey: 'MAT-HIE-012', zencioCode: 'ZEN-HIE-012', nombre: 'Hierro ADN 420 Ø 12mm Barra 12m', familia: 'Aceros y Estructuras', resourceType: 'material', gestBaseUnit: 'BARRA', ferreSku: 'EST-00001' },
  { resourceKey: 'MAT-HIE-010', zencioCode: null, nombre: 'Acero ADN 420 Ø 10mm / Ø 8mm / Ø 6mm', familia: 'Aceros y Estructuras', resourceType: 'material', gestBaseUnit: 'KG', ferreSku: 'EST-00002' },
  { resourceKey: 'MAT-MAL-Q188', zencioCode: null, nombre: 'Malla electrosoldada SIMA Q188 (Ø6 15x15)', familia: 'Aceros y Estructuras', resourceType: 'material', gestBaseUnit: 'M2', ferreSku: 'EST-00003' },
  { resourceKey: 'MAT-VIG-T11', zencioCode: null, nombre: 'Vigueta pretensada de hormigón T11', familia: 'Aceros y Estructuras', resourceType: 'material', gestBaseUnit: 'ML', ferreSku: 'EST-00004' },
  { resourceKey: 'MAT-BOV-SAP', zencioCode: null, nombre: 'Bovedilla cerámica hueca SAP 12x38x25cm', familia: 'Aceros y Estructuras', resourceType: 'material', gestBaseUnit: 'UN', ferreSku: 'EST-00005' },
  { resourceKey: 'MAT-BOV-EPS', zencioCode: null, nombre: 'Bovedilla EPS alta densidad (100x42x10cm)', familia: 'Aceros y Estructuras', resourceType: 'material', gestBaseUnit: 'UN', ferreSku: 'EST-00006' },

  // ── Encofrados y Aislaciones ──
  { resourceKey: 'MAT-ENC-FEN', zencioCode: null, nombre: 'Encofrado fenólico 18mm y puntales', familia: 'Encofrados y Aislaciones', resourceType: 'material', gestBaseUnit: 'M2', ferreSku: 'ENC-00001' },
  { resourceKey: 'MAT-FIL-200', zencioCode: null, nombre: 'Film de polietileno negro 200 micrones', familia: 'Encofrados y Aislaciones', resourceType: 'material', gestBaseUnit: 'M2', ferreSku: 'ENC-00002' },

  // ── Construcción en Seco, Aberturas y Terminaciones ──
  { resourceKey: 'MAT-YES-125', zencioCode: null, nombre: 'Placa de yeso estándar 12.5 mm', familia: 'Construcción en Seco', resourceType: 'material', gestBaseUnit: 'M2', ferreSku: 'SEC-00001' },
  { resourceKey: 'MAT-PER-070', zencioCode: null, nombre: 'Perfilería montante y solera 70 mm', familia: 'Construcción en Seco', resourceType: 'material', gestBaseUnit: 'ML', ferreSku: 'SEC-00002' },
  { resourceKey: 'MAT-MAS-032', zencioCode: null, nombre: 'Masilla para juntas Durlock 32 kg', familia: 'Construcción en Seco', resourceType: 'material', gestBaseUnit: 'UN', ferreSku: 'SEC-00003' },
  { resourceKey: 'MAT-ABE-PUE', zencioCode: null, nombre: 'Puerta placa cedro / acceso principal', familia: 'Aberturas y Carpinterías', resourceType: 'material', gestBaseUnit: 'UN', ferreSku: 'ABE-00001' },
  { resourceKey: 'MAT-ABE-DVH', zencioCode: null, nombre: 'Ventana aluminio DVH / Panel vidrio laminado 6+12+6', familia: 'Aberturas y Carpinterías', resourceType: 'material', gestBaseUnit: 'M2', ferreSku: 'ABE-00002' },
  { resourceKey: 'MAT-PER-ALU', zencioCode: null, nombre: 'Perfilería aluminio estructural muro cortina', familia: 'Aberturas y Carpinterías', resourceType: 'material', gestBaseUnit: 'ML', ferreSku: 'ABE-00003' },
  { resourceKey: 'MAT-SEL-SIL', zencioCode: null, nombre: 'Sellador estructural siliconado', familia: 'Adhesivos y Selladores', resourceType: 'material', gestBaseUnit: 'UN', ferreSku: 'ADH-00004' },
  { resourceKey: 'MAT-EPO-ANC', zencioCode: null, nombre: 'Cartucho adhesivo epoxi para anclaje químico', familia: 'Adhesivos y Selladores', resourceType: 'material', gestBaseUnit: 'UN', ferreSku: 'ADH-00005' },

  // ── Instalaciones y Materiales FerrePro (Electricidad, Plomería, Pinturas, Fijaciones, Herramientas) ──
  { resourceKey: 'MAT-CAB-25C', zencioCode: null, nombre: 'Cable Unipolar 2.5 mm² Normalizado Celeste', familia: 'Electricidad e Iluminación', resourceType: 'material', gestBaseUnit: 'M', ferreSku: 'ELE-00001' },
  { resourceKey: 'MAT-TER-220', zencioCode: null, nombre: 'Termomagnética Bipolar 2x20A Curva C', familia: 'Electricidad e Iluminación', resourceType: 'material', gestBaseUnit: 'UN', ferreSku: 'ELE-00003' },
  { resourceKey: 'MAT-CAN-204', zencioCode: null, nombre: 'Caño Termofusión 20mm Agua Fría/Caliente', familia: 'Plomería y Agua', resourceType: 'material', gestBaseUnit: 'M', ferreSku: 'PLO-00001' },
  { resourceKey: 'MAT-VAL-012', zencioCode: null, nombre: 'Válvula Esférica de Paso Total 1/2 Pulgada Bronce', familia: 'Plomería y Agua', resourceType: 'material', gestBaseUnit: 'UN', ferreSku: 'PLO-00002' },
  { resourceKey: 'MAT-TOR-T1', zencioCode: null, nombre: 'Tornillo Autoperforante T1 Punta Aguja 8x1/2', familia: 'Fijaciones', resourceType: 'material', gestBaseUnit: 'UN', ferreSku: 'FIJ-00001' },
  { resourceKey: 'MAT-LAT-INT', zencioCode: null, nombre: 'Látex Interior Lavable Antihongo Blanco', familia: 'Pinturas', resourceType: 'material', gestBaseUnit: 'L', ferreSku: 'PIN-00001' },
  { resourceKey: 'MAT-TAL-650', zencioCode: null, nombre: 'Taladro Percutor 650W Mandril 13mm', familia: 'Herramientas', resourceType: 'material', gestBaseUnit: 'UN', ferreSku: 'HER-00001' },

  // ── Mano de Obra y Subcontratos de Obra (APUs GestObras) ──
  { resourceKey: 'MO-ALB-OFI', zencioCode: null, nombre: 'Oficial albañil (mampostería / revoques / hormigón)', familia: 'Mano de Obra', resourceType: 'labor', gestBaseUnit: 'H', ferreSku: 'MO-00001' },
  { resourceKey: 'MO-ARM-OFI', zencioCode: null, nombre: 'Oficial armador (acero ADN 420 / encofrados)', familia: 'Mano de Obra', resourceType: 'labor', gestBaseUnit: 'H', ferreSku: 'MO-00002' },
  { resourceKey: 'MO-AYU-OBR', zencioCode: null, nombre: 'Ayudante de obra', familia: 'Mano de Obra', resourceType: 'labor', gestBaseUnit: 'JORNADA', ferreSku: 'MO-00003' },
  { resourceKey: 'MO-ELE-INS', zencioCode: null, nombre: 'Instalador electricista matriculado', familia: 'Mano de Obra', resourceType: 'labor', gestBaseUnit: 'H', ferreSku: 'MO-00004' },
  { resourceKey: 'MO-PLO-INS', zencioCode: null, nombre: 'Instalador sanitarista / termofusión', familia: 'Mano de Obra', resourceType: 'labor', gestBaseUnit: 'H', ferreSku: 'MO-00005' },
  { resourceKey: 'MO-SEC-COL', zencioCode: null, nombre: 'Colocador de placa de yeso / construcción en seco', familia: 'Mano de Obra', resourceType: 'labor', gestBaseUnit: 'M2', ferreSku: 'MO-00006' },
  { resourceKey: 'SUB-MOV-SUE', zencioCode: null, nombre: 'Corte mecánico, carga y retiro de suelo sobrante', familia: 'Subcontratos', resourceType: 'subcontract', gestBaseUnit: 'M3', ferreSku: 'SUB-00001' },
]

export function findGestMasterByCode(zencioCode) {
  if (!zencioCode || typeof zencioCode !== 'string') return null
  const norm = zencioCode.trim().toUpperCase()
  return GEST_MASTER_CATALOG_ITEMS.find(it => it.zencioCode === norm) || null
}

/**
 * Contrato de lectura: referencia del catálogo Gest disponible para FerrePro.
 */
export function getGestCatalogReference({ organizationId }) {
  if (!organizationId || typeof organizationId !== 'string') {
    throw new Error('organizationId es obligatorio para consultar la referencia del catálogo Gest')
  }
  return {
    contractVersion: GEST_CATALOG_CONTRACT_VERSION,
    organizationId,
    authority: 'ZencioGest',
    items: GEST_MASTER_CATALOG_ITEMS.map(item => ({ ...item })),
    obraResources: OBRA_RESOURCES_REFERENCE.map(res => ({
      ...res,
      homologationStatus: res.zencioCode ? 'homologado' : 'pendiente_homologacion',
    })),
  }
}
