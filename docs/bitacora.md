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
