# Corrección de Etapa 2: FerrePro Market como MVP de proveedor

**Repositorio:** `Patozenker/FerrePro`  
**Base funcional:** Etapa 2, commit `0f4acd93d65e4c3c8ff3442e941de5cf1024d772`  
**Destino:** `main`

## Objetivo

Corregir la frontera funcional entre FerrePro y ZencioGest Obras y convertir la pantalla Market actual, que hoy se presenta principalmente como una tabla/lista de precios, en un MVP de marketplace de proveedores reconocible, navegable y visualmente cuidado.

No se solicita rehacer FerrePro ni ampliar el alcance comercial. Se solicita corregir lo que quedó mal en Etapa 2 y completar la experiencia visual mínima del MVP.

## 1. Responsabilidad de cada aplicación

### FerrePro: lado proveedor

FerrePro representa a las empresas que publican y administran sus ofertas.

Debe permitir:
- Navegar un catálogo de productos y servicios publicados.
- Ver una ficha individual de cada producto/servicio.
- Identificar claramente al proveedor, marca, presentación, unidad, precio publicado, condición de IVA y vigencia.
- Cambiar entre las seis empresas ficticias de prueba.
- Administrar las ofertas de la empresa activa: crear, editar, publicar y pausar.
- Mantener el aislamiento: una empresa no puede editar ofertas de otra.

### ZencioGest Obras: lado comprador

La matriz comparativa multiproveedor es una herramienta de decisión del presupuestista y pertenece a GestObras, no a FerrePro.

Por lo tanto, en la interfaz de FerrePro:
- Quitar la vista/pestaña **Matriz Comparativa Multiproveedor**.
- Quitar acciones o textos que presenten FerrePro como pantalla de selección de precio para un APU.
- No mostrar un botón “Comparar” que lleve a una matriz dentro de FerrePro.
- No presentar el snapshot como una selección realizada desde el APU de GestObras.

La lógica reutilizable de normalización, comparación y creación de snapshots podrá conservarse en módulos/servicios si sirve al contrato de integración o a GestObras. No borrar ni romper contratos, datos ni pruebas por el solo hecho de retirar esa experiencia de la UI de FerrePro.

La integración de la matriz y selección en GestObras queda para una autorización separada. Este encargo no autoriza modificar ZencioGestV2Lite, ZencioCore ni ningún proyecto protegido.

## 2. Market debe parecer un marketplace, no una lista de precios

La vista principal del Market debe ser un **catálogo visual en grilla de tarjetas (boxes/cards) por producto u oferta**.

Cada tarjeta debe mostrar, con jerarquía visual clara:
- Nombre del producto o servicio.
- Imagen/fotografía representativa cuando exista; si no existe, placeholder prolijo por categoría. No usar imágenes rotas ni repetir imágenes engañosas.
- Marca y familia/categoría.
- Empresa proveedora.
- Presentación comercial y equivalencia/unidad base cuando corresponda.
- Precio publicado destacado.
- Condición de IVA y vigencia en texto secundario.
- Estado de publicación cuando corresponda.
- Acción principal “Ver detalle”.

Las tarjetas deben tener altura y estructura consistentes, buen espaciado, bordes/radios discretos y estados hover/focus accesibles. En escritorio usar grilla adaptable de varias columnas; en tablet y móvil reducir columnas sin desbordes. La tarjeta debe seguir siendo legible en pantallas pequeñas.

El catálogo debe conservar búsqueda y filtros útiles: texto, materiales/servicios, familia, empresa y estado. Los filtros deben ocupar una franja compacta, sin competir visualmente con los productos.

No hace falta implementar carrito, checkout, pagos ni pedidos. El objetivo es un MVP de publicación y consulta de ofertas, no un e-commerce transaccional completo.

## 3. Ficha de producto/servicio

Al pulsar “Ver detalle”, abrir una ficha/modal/panel coherente con el diseño del catálogo que amplíe:
- Nombre, descripción, marca y categoría.
- Proveedor.
- Precio y moneda.
- Presentación comercial, unidad y factor de conversión explícito.
- SKU FerrePro y SKU del proveedor.
- `zencio_code` cuando esté homologado; si no, mostrar “Pendiente de homologación”.
- IVA/condición fiscal y vigencia.
- Estado de publicación.

La ficha es informativa para quien consulta el Market. No debe ofrecer selección para APU ni comparación con otros proveedores.

## 4. Administración de ofertas

Mantener una vista diferenciada para la empresa activa:
- Listado de sus propias ofertas.
- Crear y editar ofertas.
- Publicar/pausar ofertas.
- Selector visible de empresa activa.
- Identificación clara de que las seis empresas son datos ficticios de prueba.

La administración puede usar tabla compacta si mejora la edición. La exigencia de tarjetas aplica principalmente al catálogo público del Market, no obliga a convertir formularios o grillas administrativas en tarjetas gigantes.

## 5. CSS mínimo y dirección visual

Agregar una capa CSS pequeña, consistente y reutilizable para que Market se vea como un MVP terminado sin rediseñar todo FerrePro.

Dirección visual:
- Identidad industrial/comercial moderna.
- Base grafito/azul petróleo, superficies diferenciadas y acento naranja industrial, respetando el tema actual de FerrePro cuando sea posible.
- Tipografía legible, jerarquía clara de títulos, categorías y precios.
- Tarjetas de producto visualmente protagonistas.
- Botones, filtros, badges y ficha con estados hover/focus/disabled.
- Responsive real para escritorio, tablet y móvil.

Preferir clases CSS reutilizables y variables/ tokens existentes antes que seguir agregando estilos inline extensos. No introducir una librería de UI ni una dependencia pesada para resolver este alcance.

No rediseñar Dashboard, Inventario, Ventas ni el resto de FerrePro. El ajuste visual se concentra en Market y sus componentes.

## 6. Datos, códigos y contratos que deben preservarse

No alterar las reglas ya implementadas en Etapa 2:
- Conservar intactos los SKU originales de FerrePro y los SKU de proveedores.
- `zencio_code` es una referencia adicional de homologación, no reemplaza SKU.
- No importar ni sincronizar el catálogo completo de Gest.
- Los recursos sin código confirmado continúan como pendientes de homologación.
- Mantener las seis empresas de prueba y el selector con aislamiento real de edición.
- Mantener conversiones explícitas y validación dimensional.
- Mantener precios en minor units enteros.
- Mantener condiciones de IVA, vigencia y moneda.
- Mantener los contratos HTTP existentes y la validación de organización.
- No modificar el catálogo, APUs, presupuestos ni base de datos de Gest.

## 7. Criterios de aceptación

La corrección se considera terminada cuando:

1. Al entrar a Market se ve un catálogo en grilla con tarjetas por producto/oferta, no una tabla de precios como vista principal.
2. Las tarjetas muestran información suficiente para reconocer producto, proveedor, presentación y precio.
3. Se puede abrir una ficha de detalle completa.
4. Se puede buscar y filtrar el catálogo.
5. El selector permite cambiar entre las seis empresas de prueba.
6. La administración permite gestionar únicamente las ofertas de la empresa activa.
7. La matriz comparativa y la selección para APU ya no aparecen como funciones de la UI de FerrePro.
8. Se preservan datos, SKU, homologaciones, conversiones, contratos y snapshots existentes que sigan siendo necesarios para integración.
9. La grilla se adapta correctamente a escritorio, tablet y móvil.
10. Build de producción y pruebas de Market pasan. No alcanza con transpilar JSX: ejecutar `npm install` (o el procedimiento reproducible del proyecto), `npm run build` y las pruebas disponibles, informando cualquier limitación real.

## 8. Límites de ejecución y entrega

- Trabajar únicamente en `Patozenker/FerrePro`, rama `main`.
- No modificar ZencioGestV2Lite, ZencioCore ni datos productivos.
- No ampliar el alcance a marketplace particular completo, Zencio Market global, carrito, checkout, pagos, pedidos, logística, CRM o gestión integral de personal.
- No crear otra arquitectura ni repetir una auditoría integral.
- Hacer una corrección acotada sobre la implementación existente.
- Entregar SHA del commit, archivos principales modificados, capturas de Market en escritorio y móvil, resultado de build/tests y limitaciones pendientes.

**Resultado esperado:** FerrePro se presenta como un marketplace básico del lado proveedor, con catálogo visual de tarjetas, fichas y administración de ofertas. La comparación multiproveedor y la elección del precio para el presupuesto viven en ZencioGest Obras.
