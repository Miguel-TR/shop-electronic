# Bitácora

## 2026-12-21 · Etapa 1: catálogo en React

**Hecho:** catálogo en `web/` con React, TypeScript, Redux Toolkit y CSS Modules, y endpoints `GET /api/productos` y `GET /api/sesion`.

**Verificación:** `npm run lint` sin errores, `npm test` con 56 tests aprobados (50 del servidor y 6 de componentes) y `npm run build` correcto. En el navegador se probó filtrar y agregar al carrito con un usuario cliente, y el diseño a 1366 y 390 px de ancho.

| Hallazgo | Evidencia | Veredicto |
| --- | --- | --- |
| `%` y `_` en la búsqueda actuaban como comodines de `LIKE` | El test de parámetros de `tests/productos.test.mjs` falló hasta corregir el escape | Ajustar: hecho |
| npm instaló React 18 y 19 a la vez | Los 6 tests de componentes fallaron | Ajustar: versión fijada con `overrides` |
| Una compra ajena respondía `403` | Regla de control de acceso de `AGENTS.md` | Ajustar: ahora responde `404` |
| La regla de `cooperativa_id` no corresponde a esta base | La columna no existe | Ajustar: se reemplazó por el usuario autenticado |

## 2026-12-21 · De Shop Electronic a BikeJuy

**Hecho:** marca, categorías, textos, fotos y productos de ciclismo. El catálogo anterior se reemplazó con `db/bikejuy.sql`, con respaldo previo.

**Verificación:** lint y build correctos, y 58 tests aprobados (52 del servidor y 6 de componentes). El script se ensayó en una copia de la base: con un producto vendido se frena sin cambiar nada, y se puede repetir sin duplicar datos. También se probó crear una base desde cero.

| Hallazgo | Evidencia | Veredicto |
| --- | --- | --- |
| El panel tenía marcas y categorías escritas en la vista | `crear-producto.ejs` listaba SAMSUNG, LG, etc. | Ajustar: ahora se leen de la base |
| Los dumps no incluían `product_purchase` | Una instalación nueva no podía registrar compras | Ajustar: se agregó `db/esquema.sql` |

## 2026-12-22 · CI y etapa 2: detalle, carrito y compra

**Hecho:** CI en GitHub Actions, pantallas React de detalle y carrito, y endpoints `/api/productos/:id`, `/api/carrito` y `/api/compras`.

**Verificación:** lint y build correctos, y 104 tests aprobados (87 del servidor y 17 de componentes). El CI pasó en GitHub con el commit que lo agrega. En una copia de la base, 10 rondas de dos compras simultáneas de la última unidad dieron siempre un `201` y un `409`, y una falla a mitad de la compra no dejó registros. En Chrome se recorrió detalle, login, regreso, carrito y compra, con capturas a 390 y 1366 px.

| Hallazgo | Evidencia | Veredicto |
| --- | --- | --- |
| Dos compras simultáneas podían vender más que el stock | `purchaseController.create` leía el stock fuera de la transacción | Ajustar: hecho con `FOR UPDATE` |
| Un producto eliminado trababa la compra | Seguía en la sesión aunque el carrito no lo mostraba | Ajustar: se quita al leer el carrito |
| El precio podía cambiar sin aviso antes de comprar | El total se recalculaba al confirmar | Ajustar: responde `409` y recarga |
| Más de 255 unidades no entran en `product_purchase.amount` | La columna es `tinyint unsigned` | Ajustar: se valida el límite |

## 2026-12-22 · Etapa 3: login, registro y perfil

**Hecho:** pantallas React de ingreso, registro y "Mi cuenta", y endpoints `/api/sesion` (ingresar y salir), `/api/usuarios`, `/api/perfil` y `/api/perfil/clave`.

**Verificación:** lint y build correctos, y 140 tests aprobados (111 del servidor y 29 de componentes). En Chrome, con una base de prueba, se recorrió registro, ingreso, edición, cambio de clave y salida, y se comprobó que las pantallas EJS comparten la sesión. Capturas a 390 px, y el perfil también a 1366 px.

| Hallazgo | Evidencia | Veredicto |
| --- | --- | --- |
| El id de sesión no cambiaba al ingresar (fijación de sesión) | `loginProcess` reutilizaba la sesión anterior | Ajustar: se regenera en React y en EJS |
| Las imágenes de perfil no tenían límite de tamaño | `userAvatar.js` sin `limits` | Ajustar: máximo 5 MB |
| Un campo enviado como lista podía llegar a la consulta | `isEmail` valida cada elemento de la lista | Ajustar: se exige texto |
| El login en EJS revela si un email está registrado | `validateLogin.js` responde mensajes distintos | Ajustar: resuelto en la API; EJS se retira en la etapa 5 |
| No hay límite de intentos de ingreso | Ni la API ni EJS cuentan los fallos | Ajustar: resuelto en la entrada siguiente |
| Cambiar la clave no anula "Recordarme" en otros dispositivos | La cookie solo guarda el email firmado | Ajustar: resuelto en la entrada siguiente |

## 2026-12-22 · Seguridad del ingreso

**Hecho:** límite de intentos de ingreso y cierre de los demás dispositivos al cambiar la clave, en React y en EJS, sin dependencias nuevas.

**Verificación:** lint y build correctos, y 147 tests aprobados (118 del servidor y 29 de componentes). `tests/seguridad.test.mjs` cubre bloqueo, liberación a los 15 minutos, pedidos simultáneos, límite por IP, vencimiento de la cookie y cierre de otras sesiones.

| Hallazgo | Evidencia | Veredicto |
| --- | --- | --- |
| Contar solo los fallos deja pasar pedidos simultáneos | La clave se verifica después de consultar la base | Ajustar: se cuenta antes de verificar |
| Al cambiar la clave en EJS, la sesión guardaba otro hash | `renderUpdatePass` llamaba dos veces a `hashSync` | Ajustar: se calcula una vez |
| "Recordarme" no vencía en el servidor | El plazo solo estaba en el navegador | Ajustar: la cookie firmada incluye el vencimiento |

## 2026-12-22 · Etapa 4: compras y administración

**Hecho:** historial y detalle de compras, estados de pedido, alta, edición y baja de productos, y roles de usuarios en React, con sus endpoints. La base suma la columna `purchases.estado` con `db/estados-pedido.sql`.

**Verificación:** lint y build correctos, y 191 tests aprobados (154 del servidor y 37 de componentes). En una base de prueba se ejecutó el script SQL y se recorrió todo en Chrome, incluida la subida de una foto. Dos cancelaciones simultáneas dieron `200` y `409`, así que el stock se devuelve una sola vez.

| Hallazgo | Evidencia | Veredicto |
| --- | --- | --- |
| Solo se podía crear un producto sin foto | `products.image` es única y todos recibían `default-image.png` | Ajustar: la foto es obligatoria al crear |
| Títulos y descripciones largos o repetidos llegaban a la base | Columnas de 50 y 200 caracteres sin validar | Ajustar: se validan antes |
| Precio 0 permitía cargar un producto que no se podía comprar | `product_purchase.subtotal` exige más de 0 | Ajustar: el precio final debe ser mayor a 0 |
| Eliminar un producto vendido daba error 500 | Clave foránea de `product_purchase` | Ajustar: responde `409` con una explicación |
| Las fotos reemplazadas quedaban en el disco | Apareció al recorrer alta y baja en Chrome | Ajustar: se borran desde la API |
| Editar un producto pisa el stock si alguien compra mientras tanto | El formulario envía el stock total, no la diferencia | Ajustar: pendiente |

## 2026-12-22 · Etapa 5: retiro de EJS

**Hecho:** se retiraron las vistas EJS, sus rutas y controladores, el CSS y el JavaScript anteriores, y las dependencias `ejs`, `method-override` y `mysql`. Portada, "Sobre nosotros", contacto y créditos pasaron a React. También se resolvió el pendiente del stock al editar.

**Verificación:** lint y build correctos, y 189 tests aprobados (147 del servidor y 42 de componentes; bajan porque se quitaron los de EJS). En Chrome, con una base de prueba, se recorrieron direcciones anteriores, páginas nuevas y una venta hecha con el formulario de edición abierto.

| Hallazgo | Evidencia | Veredicto |
| --- | --- | --- |
| Editar un producto pisaba las ventas simultáneas | El formulario enviaba el stock total | Ajustar: solo se guarda si se modifica, y responde `409` si cambió |
| El dashboard todavía usa la API anterior | `InitDataContext.tsx` de AdminPanel pide `/api/products/` y `/api/users/` | Descartar el retiro por ahora |
| Contacto mostraba una dirección de ejemplo y redes sin enlace | "X street, Y road" y `href="#"` en `contact.ejs` | Ajustar: no se migraron |
