# Impacto

## Etapa 1: catálogo en React

- **Se agrega:** `/catalogo/`, `GET /api/productos` y `GET /api/sesion`.
- **Cambia:** el detalle de una compra ajena responde `404` en lugar de `403`, para no revelar que existe.
- **No cambia:** la home en EJS, el carrito, las compras, el login, `/api/products` ni la base de datos.
- **Instalación:** hay que ejecutar `npm install` y `npm run build` para que `/catalogo/` esté disponible.
- **Riesgo:** hasta la etapa 5 el catálogo existe en EJS y en React, y un cambio visual hay que hacerlo en los dos.

## Cambio de rubro: de electrónica a ciclismo

- **Datos:** `db/bikejuy.sql` reemplaza productos, marcas y categorías. Usuarios y compras no cambian.
- **Se agrega:** `/creditos`, con autor y licencia de cada foto (la lista está en `src/services/creditos.js`).
- **Cambia:** el panel lee marcas y categorías de la base en lugar de tenerlas escritas en la vista.
- **No cambia:** el nombre de la base (`shop_electronic`) ni las direcciones de la API.
- **Pendiente:** el dashboard todavía muestra el nombre anterior.
