# Impacto

## Etapa 1: catálogo en React

- **Se agrega:** `/catalogo/`, `GET /api/productos` y `GET /api/sesion`.
- **Cambia:** el detalle de una compra ajena responde `404` en lugar de `403`, para no revelar que existe.
- **No cambia:** la home en EJS, el carrito, las compras, el login, `/api/products` ni la base de datos.
- **Instalación:** hay que ejecutar `npm install` y `npm run build` para que `/catalogo/` esté disponible.
- **Riesgo:** hasta la etapa 5 el catálogo existe en EJS y en React, y un cambio visual hay que hacerlo en los dos.
