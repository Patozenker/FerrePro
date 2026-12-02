# Etapa 2B: FerrePro Market como marketplace navegable con carrito y pedido de prueba

**Repositorio:** `Patozenker/FerrePro`  
**Rama:** `main`  
**Base funcional:** corrección visual Etapa 2, commit `970539c8d3f1b949be727f64ee90386a97cb8fd1`

## Objetivo

Completar la experiencia de compra de prueba de FerrePro Market. El Market debe sentirse y funcionar como un marketplace para compradores, no como una solapa administrativa ni como una lista de precios.

El usuario debe poder:
1. Entrar a una portada pública del Market.
2. Buscar y explorar publicaciones de productos y servicios.
3. Abrir una página individual por publicación.
4. Agregar productos/servicios al carrito.
5. Revisar y modificar el carrito.
6. Avanzar a una confirmación de pedido de prueba.
7. Ver el pedido confirmado y su detalle.

No se implementan pagos reales, facturación, logística ni contratación/ejecución integral de servicios.

## 1. Separación de experiencias

FerrePro debe distinguir claramente dos áreas:

### A. Market público (comprador)
Una experiencia de marketplace independiente de la navegación administrativa:
- Portada y catálogo.
- Búsqueda y categorías.
- Página individual de publicación.
- Carrito.
- Confirmación del pedido de prueba.
- Historial o pantalla de confirmación accesible para consultar el pedido creado, según la persistencia disponible en el proyecto.

El comprador no debe aterrizar en una tabla de administración ni necesitar entrar al selector de empresa para navegar el Market.

### B. Administración (proveedor)
Mantener la administración actual de ofertas:
- Selector de las seis empresas ficticias.
- Cada empresa administra únicamente sus propias publicaciones/ofertas.
- Crear, editar, publicar y pausar ofertas.
- La administración debe estar visual y navegablemente separada del Market público.

El selector de empresa es una herramienta de contexto administrativo/prueba, no un filtro obligatorio para el comprador. El catálogo público puede mostrar publicaciones de las seis empresas.

## 2. Portada y catálogo público

Diseñar una portada reconocible como marketplace:
- Header propio del Market con marca, buscador, acceso al carrito y navegación de categorías.
- Sección de categorías de materiales y servicios.
- Productos/servicios destacados y catálogo en grilla de tarjetas.
- Cada tarjeta muestra imagen o placeholder correcto por categoría, nombre, proveedor, presentación/unidad y precio.
- Indicador de cantidad de artículos del carrito.
- Diseño responsive en escritorio, tablet y móvil.

No debe parecer una pestaña interna del ERP. Dentro de FerrePro puede existir un acceso desde el menú lateral, pero al entrar al Market su shell visual debe ser propio y claramente diferenciado.

## 3. Página individual de publicación

Al abrir una tarjeta, navegar a una página de detalle propia (ruta o vista de página, no solamente un modal pequeño).

Debe incluir:
- Galería/imagen principal o placeholder.
- Nombre, marca, categoría y descripción.
- Empresa proveedora.
- Precio publicado, moneda, IVA/condición fiscal y vigencia.
- Presentación comercial, unidad de contratación y equivalencia base cuando aplique.
- SKU FerrePro, SKU proveedor y `zencio_code` cuando exista; si no, “Pendiente de homologación”.
- Selector de cantidad compatible con unidad/presentación.
- Botón principal **Agregar al carrito**.
- Acción **Comprar ahora**, que lleva al flujo de compra con ese ítem.
- Para servicios/mano de obra, indicar claramente unidad de contratación (hora, jornada, m², etc.). Permitir agregarlos al carrito como ítems de pedido de prueba, sin prometer agenda, disponibilidad operativa ni contratación legal.

No mostrar comparación multiproveedor ni selección de precio para APU en esta página.

## 4. Carrito funcional

Implementar un carrito real de prueba:
- Agregar ítems desde tarjetas y página de detalle.
- Mostrar imagen, publicación, proveedor, presentación/unidad, precio unitario, cantidad y subtotal.
- Cambiar cantidades y quitar ítems.
- Mostrar subtotal por ítem y total general.
- Mantener separado el proveedor de cada línea.
- Si se agregan publicaciones de varios proveedores, conservarlas en un único carrito y mostrar agrupación visual por proveedor. La confirmación debe preservar esa agrupación y el detalle de cada línea.
- Evitar duplicar una misma línea si el usuario vuelve a agregar la misma publicación: incrementar cantidad o consolidar la línea.
- Validar cantidades positivas y respetar las unidades/presentaciones de la publicación.
- Persistir el carrito según el mecanismo local existente para que no desaparezca al cambiar de página o recargar durante la prueba.
- El precio y los datos comerciales usados en el pedido deben guardarse como snapshot al confirmar, sin depender de cambios futuros en la oferta.

No introducir inventario/stock en tiempo real. No bloquear la compra por una disponibilidad que el MVP no administra.

## 5. Confirmación de pedido de prueba

Al continuar desde el carrito, mostrar un resumen final y una acción explícita **Confirmar pedido de prueba**.

La confirmación debe:
- Crear un registro de pedido de prueba con identificador único.
- Guardar fecha/hora, comprador de prueba disponible en el contexto o datos mínimos del formulario, líneas, cantidades, proveedor por línea, precio unitario, moneda, impuestos/condición fiscal y totales como snapshot.
- Mostrar pantalla de éxito con número/identificador de pedido y detalle.
- Permitir volver al Market y consultar el pedido generado.
- Si hay varios proveedores, conservar agrupación por proveedor dentro del pedido o generar subpedidos vinculados a un mismo checkout; documentar claramente el comportamiento implementado.

La confirmación es simulada/local/de prueba. Debe indicarse inequívocamente **“Pedido de prueba: no se realizó ningún pago ni se generó una factura o envío”**.

No integrar pasarela de pago, cobro, facturación fiscal, logística, cálculo de envío, tracking, stock ni órdenes reales de compra. No enviar pedidos a proveedores reales.

## 6. Relación con ZencioGest Obras

Esta entrega se concentra en FerrePro y permite probar el recorrido marketplace de forma independiente.

La matriz comparativa multiproveedor sigue perteneciendo exclusivamente a ZencioGest Obras. No reintroducirla en FerrePro.

La futura integración con GestObras se realizará después de validar este MVP y requerirá autorización/instrucción separada. En esa etapa:
- GestObras consultará ofertas de FerrePro.
- El usuario podrá revisar precios desde el contexto de presupuesto/APU.
- La matriz comparativa y selección de oferta vivirán en GestObras.
- Se conservará snapshot del precio elegido.
- Se evaluará cómo convertir la selección en pedido de compra, sin asumir que el checkout público de FerrePro reemplaza el flujo de compras de Gest.

Este documento NO autoriza modificar `ZencioGestV2Lite`, `ZencioCore`, Obras, APUs, presupuestos ni bases de datos productivas.

## 7. Datos y reglas previas que deben preservarse

- Conservar SKU originales FerrePro y SKU de proveedores.
- Mantener `zencio_code` como referencia adicional, sin reemplazar SKU.
- Mantener los seis proveedores ficticios y el aislamiento de administración por empresa.
- Mantener conversiones dimensionales explícitas y validación de factores.
- Mantener precios en minor units enteros.
- Mantener moneda, IVA/condición fiscal y vigencia.
- Mantener contratos HTTP actuales y validación de organización.
- Mantener datos de prueba claramente identificados como ficticios.
- No importar ni sincronizar el catálogo completo de Gest.
- No modificar las ofertas originales de manera destructiva.

## 8. Diseño y experiencia visual

El resultado debe tener una identidad visual propia de marketplace:
- Header de tienda con buscador y carrito visibles.
- Navegación de categorías.
- Tarjetas visuales de publicaciones.
- Página de detalle con imagen y bloque de compra claramente jerarquizado.
- Carrito y confirmación con resumen legible.
- Estados vacíos, carga, error y confirmación.
- Responsive real para escritorio, tablet y móvil.
- Reutilizar el sistema visual/CSS incorporado en la corrección anterior y extenderlo coherentemente.
- No convertir el Market público en una pantalla administrativa oscura con tablas.
- No agregar dependencias pesadas si el stack actual permite resolverlo.

La prioridad es claridad y experiencia de compra, no imitar exactamente la marca ni los componentes propietarios de otro marketplace.

## 9. Criterios de aceptación

1. El acceso a Market abre una portada de marketplace diferenciada del ERP.
2. El comprador puede buscar y recorrer categorías y publicaciones de las seis empresas.
3. Cada publicación abre su propia página de detalle.
4. Se puede agregar al carrito desde la tarjeta o el detalle.
5. El carrito persiste durante la navegación/recarga y permite modificar cantidades y eliminar líneas.
6. El carrito agrupa visualmente líneas por proveedor y calcula subtotales/total correctamente.
7. Se puede confirmar un pedido de prueba y obtener un identificador único.
8. El pedido conserva snapshot de publicaciones, cantidades, precios, proveedor, impuestos/condiciones y totales.
9. La pantalla de confirmación aclara que no hubo pago, factura ni envío real.
10. Se puede volver al Market y consultar el pedido de prueba creado.
11. La administración sigue aislada por empresa y separada de la experiencia compradora.
12. No existe matriz comparativa multiproveedor ni selección para APU en la UI de FerrePro.
13. No se modifica ZencioGestV2Lite, ZencioCore ni datos productivos.
14. Build de producción y pruebas pasan; agregar pruebas para carrito, consolidación de líneas, cálculo de totales, persistencia, confirmación y snapshots.
15. Entregar capturas de portada, detalle, carrito y confirmación en escritorio y móvil, además del SHA, build y tests.

## 10. Límites y entrega

- Trabajar únicamente en `Patozenker/FerrePro`, rama `main`.
- Corregir sobre la implementación actual; no rehacer el proyecto.
- No ampliar a pagos reales, facturación, logística, inventario realtime, CRM ni gestión integral de personal.
- No modificar GestObras en esta entrega.
- Entregar un commit claro, lista breve de archivos, capturas y resultados verificables de build/tests.

**Resultado esperado:** un marketplace de prueba reconocible y funcional en FerrePro: el comprador explora publicaciones, entra a una página de producto, agrega al carrito y confirma un pedido simulado. Una vez validado este recorrido, retomaremos la integración y experiencia de compra desde ZencioGest Obras.
