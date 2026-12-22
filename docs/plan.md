# Plan de migración a React

La tienda en EJS sigue funcionando mientras cada pantalla se reemplaza por su versión en React (`web/`). Los endpoints nuevos van en `api/`, con rutas, servicios y datos separados.

| Etapa | Contenido | Estado |
| --- | --- | --- |
| 1 | Catálogo: filtros, orden, búsqueda y `GET /api/productos` | Hecho |
| 2 | Detalle de producto, carrito y compra | Hecho |
| 3 | Login, registro y perfil | Hecho |
| 4 | Compras del cliente y pantallas de administración | Hecho |
| 5 | Retirar EJS, `/api/products` y el CSS anterior | Pendiente |
| Transversal | CI: lint, tests y build en cada push | Hecho |

## Decisiones

- **TypeScript en el front, JavaScript en el backend.** Permite cumplir la regla de props tipadas sin reescribir el servidor.
- **Un mismo origen.** Express sirve el build en `/catalogo`; en desarrollo, Vite reenvía el resto a Express. La sesión se comparte sin configurar CORS.
- **El precio final lo calcula el servidor.** El carrito y el catálogo usan la misma función.
- **`/api/products` se mantiene** porque lo consume el dashboard.
- **El detalle es público.** El login se pide al usar el carrito y después se vuelve a la misma pantalla.
- **Una sola regla de compra.** React y EJS usan `api/servicios/compras.js`, que bloquea el stock dentro de la transacción.
- **Sin React Router.** Son tres pantallas y se navega con enlaces; `Pantalla.tsx` elige según la URL.
- **Los pedidos tienen estado.** Pendiente, preparado, entregado y cancelado; los dos últimos son finales y cancelar devuelve el stock.
- **Un producto vendido no se elimina.** Se deja con stock 0 para conservar el historial.
