# Plan de migración a React

La tienda en EJS sigue funcionando mientras cada pantalla se reemplaza por su versión en React (`web/`). Los endpoints nuevos van en `api/`, con rutas, servicios y datos separados.

| Etapa | Contenido | Estado |
| --- | --- | --- |
| 1 | Catálogo: filtros, orden, búsqueda y `GET /api/productos` | Hecho |
| 2 | Detalle de producto y carrito | Pendiente |
| 3 | Login, registro y perfil | Pendiente |
| 4 | Compras del cliente y pantallas de administración | Pendiente |
| 5 | Retirar EJS, `/api/products` y el CSS anterior | Pendiente |
| Transversal | CI: lint, tests y build en cada push | Pendiente |

## Decisiones

- **TypeScript en el front, JavaScript en el backend.** Permite cumplir la regla de props tipadas sin reescribir el servidor.
- **Un mismo origen.** Express sirve el build en `/catalogo`; en desarrollo, Vite reenvía el resto a Express. La sesión se comparte sin configurar CORS.
- **El precio final lo calcula el servidor.** El carrito y el catálogo usan la misma función.
- **`/api/products` se mantiene** porque lo consume el dashboard.
