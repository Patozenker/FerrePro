# Preparación de proveedores y usuarios de prueba para integrar FerrePro Market con GestObras

**Repositorio:** `Patozenker/FerrePro`  
**Rama:** `main`  
**Base:** Etapa 2B, commit `c4490c1516ec976807212b2e78cbc966e46fd4e3`

## Objetivo

Preparar FerrePro Market para probar la futura integración con GestObras mediante varios usuarios/proveedores independientes y ofertas con precios variados.

Esta preparación es exclusivamente para probar el funcionamiento del marketplace, la consulta de ofertas y la variedad de respuestas de proveedores. No autoriza a presentar datos ficticios como cotizaciones reales ni a cargarlos en presupuestos de GestObras como información real.

## 1. Usuarios y empresas proveedoras de prueba

- Crear varios usuarios de prueba independientes, asociados a las empresas proveedoras de prueba existentes o a nuevas empresas claramente identificadas como ficticias.
- Cada usuario debe tener identidad de acceso y contexto de empresa propio.
- Respetar aislamiento: cada usuario administra solamente las ofertas de su empresa.
- El catálogo público puede mostrar las publicaciones de todos los proveedores de prueba.
- No usar cuentas, identidades ni datos personales de personas reales sin autorización.
- Documentar credenciales de prueba de forma segura para el entorno local/demo; no incluir contraseñas en el repositorio ni en código fuente.

## 2. Variedad de ofertas y precios

- Preparar ofertas alternativas para una selección representativa de materiales y servicios que utiliza GestObras.
- Incluir variaciones de precio entre proveedores para que la futura matriz comparativa pueda probar escenarios de ofertas más económicas, intermedias y más costosas.
- Conservar unidades, presentaciones, factores de conversión, moneda, IVA/condición fiscal y vigencia explícitos.
- No alterar ni duplicar de manera destructiva los SKU FerrePro, SKU de proveedor ni `zencio_code` ya existentes.
- No asignar equivalencias por similitud de nombres. Mantener pendientes de homologación los recursos sin correspondencia confirmada.

## 3. Identificación estricta de datos de prueba

Todo usuario, empresa, oferta, precio y pedido generado artificialmente para probar el sistema debe quedar inequívocamente marcado como dato de prueba/demo, tanto en el modelo como en la interfaz cuando corresponda.

Los datos sintéticos sirven para validar:
- múltiples usuarios y empresas;
- aislamiento de administración;
- diversidad de ofertas;
- conversiones y normalización;
- consulta de ofertas y futura matriz comparativa;
- selección técnica y persistencia de snapshots en un entorno de prueba.

**Está prohibido presentar estos datos sintéticos como cotizaciones reales o mezclarlos silenciosamente con información real.**

## 4. Regla obligatoria para ZencioGest Obras

La futura integración debe distinguir entre:
1. **Datos reales obtenidos de proveedores:** cotizaciones, precios, condiciones y vigencias efectivamente recibidos o verificados. Solo estos datos pueden incorporarse a presupuestos de GestObras como información real.
2. **Datos ficticios de prueba:** usuarios, empresas, ofertas y precios sintéticos creados para probar FerrePro. Deben permanecer identificados como demo y no incorporarse a presupuestos reales ni reemplazar precios reales.

GestObras no debe inventar, completar, estimar ni fabricar precios, proveedores, cotizaciones, condiciones, vigencias, marcas, presentaciones o equivalencias para llenar faltantes.

Cuando un dato real no esté disponible o no haya sido confirmado:
- mostrarlo como no informado, pendiente de cotización o pendiente de homologación, según corresponda;
- no inferirlo ni completarlo automáticamente;
- no tratar una oferta demo como real;
- conservar la procedencia y fecha de los datos efectivamente obtenidos.

La matriz comparativa de GestObras debe comparar únicamente ofertas reales verificadas cuando se utilice en presupuestos reales. En entornos de prueba podrá utilizar datos sintéticos, siempre que el entorno y cada registro estén claramente marcados como demo y aislados de la operación real.

## 5. Límites de esta tarea

- Trabajar únicamente en `Patozenker/FerrePro`, rama `main`.
- No modificar ZencioGestV2Lite, ZencioCore, Obras, APUs, presupuestos ni bases de datos productivas.
- No cambiar el checkout/pedido de prueba de Etapa 2B salvo lo estrictamente necesario para identificar el entorno demo.
- No implementar todavía la integración con GestObras.
- No convertir datos sintéticos en una fuente de precios reales.
- No crear usuarios o empresas reales sin autorización.

## 6. Entrega

Informar:
- cantidad de usuarios y empresas de prueba;
- cómo se distingue cada usuario y empresa;
- recursos con ofertas alternativas;
- cantidad de ofertas por recurso y rango de precios de prueba;
- confirmación de aislamiento entre empresas;
- pruebas automatizadas ejecutadas;
- evidencia visual del cambio;
- SHA del commit.

**Resultado esperado:** FerrePro queda preparado para simular variedad de proveedores y precios, mientras GestObras conserva una regla innegociable: sus presupuestos reales se alimentan exclusivamente con información efectivamente obtenida y verificada, nunca con datos inventados.
