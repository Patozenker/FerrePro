/**
 * Seis empresas proveedoras ficticias de prueba (DEMO) y seis usuarios de prueba independientes
 * para validar aislamiento multi-proveedor, variedad de ofertas y futura integración con GestObras.
 *
 * IMPORTANTE:
 * - Todos los registros están marcados con `isDemo: true` y `dataClassification: 'DEMO'`.
 * - No se incluyen contraseñas ni credenciales reales en el repositorio.
 */
export const MARKET_COMPANIES = [
  {
    id: 'EMP-01',
    nombre: 'Corralón Norte S.A. [DEMO]',
    esPrueba: true,
    isDemo: true,
    dataClassification: 'DEMO',
    rubroPrincipal: 'Obra Gruesa y Aglomerantes',
    cuit: '30-00000001-9',
    condicionIva: 'Responsable Inscripto',
    ciudad: 'Córdoba',
    email: 'ventas@corralon-norte.demo',
    telefono: '+54 351 000-0101',
  },
  {
    id: 'EMP-02',
    nombre: 'Hierros & Estructuras del Sur [DEMO]',
    esPrueba: true,
    isDemo: true,
    dataClassification: 'DEMO',
    rubroPrincipal: 'Aceros, Mallas y Estructuras',
    cuit: '30-00000002-7',
    condicionIva: 'Responsable Inscripto',
    ciudad: 'Rosario',
    email: 'cotizaciones@hierros-sur.demo',
    telefono: '+54 341 000-0202',
  },
  {
    id: 'EMP-03',
    nombre: 'Aberturas & Terminaciones Modelo [DEMO]',
    esPrueba: true,
    isDemo: true,
    dataClassification: 'DEMO',
    rubroPrincipal: 'Aberturas, Durlock y Pinturería',
    cuit: '30-00000003-5',
    condicionIva: 'Responsable Inscripto',
    ciudad: 'CABA',
    email: 'obras@aberturas-modelo.demo',
    telefono: '+54 11 0000-0303',
  },
  {
    id: 'EMP-04',
    nombre: 'ElectroPlom Instalaciones [DEMO]',
    esPrueba: true,
    isDemo: true,
    dataClassification: 'DEMO',
    rubroPrincipal: 'Electricidad, Plomería y Termofusión',
    cuit: '30-00000004-3',
    condicionIva: 'Responsable Inscripto',
    ciudad: 'La Plata',
    email: 'comercial@electroplom.demo',
    telefono: '+54 221 000-0404',
  },
  {
    id: 'EMP-05',
    nombre: 'Ferretería Industrial Central [DEMO]',
    esPrueba: true,
    isDemo: true,
    dataClassification: 'DEMO',
    rubroPrincipal: 'Herramientas, Fijaciones y Adhesivos',
    cuit: '30-00000005-1',
    condicionIva: 'Monotributista',
    ciudad: 'Mendoza',
    email: 'pedidos@ferre-central.demo',
    telefono: '+54 261 000-0505',
  },
  {
    id: 'EMP-06',
    nombre: 'Constructora & Oficios Red [DEMO]',
    esPrueba: true,
    isDemo: true,
    dataClassification: 'DEMO',
    rubroPrincipal: 'Mano de Obra y Subcontratos de Obra',
    cuit: '30-00000006-0',
    condicionIva: 'Monotributista',
    ciudad: 'Buenos Aires',
    email: 'oficios@red-constructora.demo',
    telefono: '+54 11 0000-0606',
  },
]

/**
 * Usuarios de prueba (DEMO) sin contraseñas en código fuente.
 * Cada usuario está vinculado exclusivamente a una empresa proveedora.
 */
export const DEMO_USERS = [
  {
    id: 'USR-DEMO-01',
    username: 'demo.corralon.norte',
    displayName: 'Operador Corralón Norte [DEMO]',
    companyId: 'EMP-01',
    rol: 'proveedor_demo',
    isDemo: true,
    dataClassification: 'DEMO',
  },
  {
    id: 'USR-DEMO-02',
    username: 'demo.hierros.sur',
    displayName: 'Operador Hierros del Sur [DEMO]',
    companyId: 'EMP-02',
    rol: 'proveedor_demo',
    isDemo: true,
    dataClassification: 'DEMO',
  },
  {
    id: 'USR-DEMO-03',
    username: 'demo.aberturas.modelo',
    displayName: 'Operador Aberturas Modelo [DEMO]',
    companyId: 'EMP-03',
    rol: 'proveedor_demo',
    isDemo: true,
    dataClassification: 'DEMO',
  },
  {
    id: 'USR-DEMO-04',
    username: 'demo.electroplom',
    displayName: 'Operador ElectroPlom [DEMO]',
    companyId: 'EMP-04',
    rol: 'proveedor_demo',
    isDemo: true,
    dataClassification: 'DEMO',
  },
  {
    id: 'USR-DEMO-05',
    username: 'demo.ferre.central',
    displayName: 'Operador Ferretería Central [DEMO]',
    companyId: 'EMP-05',
    rol: 'proveedor_demo',
    isDemo: true,
    dataClassification: 'DEMO',
  },
  {
    id: 'USR-DEMO-06',
    username: 'demo.oficios.red',
    displayName: 'Operador Oficios Red [DEMO]',
    companyId: 'EMP-06',
    rol: 'proveedor_demo',
    isDemo: true,
    dataClassification: 'DEMO',
  },
]

export function findDemoUserById(userId) {
  return DEMO_USERS.find(u => u.id === userId) || null
}
