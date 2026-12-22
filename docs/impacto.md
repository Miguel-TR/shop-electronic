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

## Etapa 2: detalle, carrito y compra en React

- **Se agrega:** `/catalogo/producto/:id`, `/catalogo/carrito`, sus endpoints y el CI en cada push y pull request.
- **Cambia:** la compra en EJS usa la regla nueva y responde `409` en lugar de `400` si falta stock.
- **Cambia:** `/login` acepta `?volver=` solo con rutas de `/catalogo/`.
- **No cambia:** las pantallas EJS, que comparten el carrito de la sesión, ni la base de datos.
- **Riesgo:** los carritos se pierden al reiniciar el servidor, y dos pestañas que compran a la vez pueden generar dos compras si alcanza el stock.

## Etapa 3: login, registro y perfil en React

- **Se agrega:** `/catalogo/login`, `/catalogo/registro`, `/catalogo/perfil` y sus endpoints.
- **Cambia:** el encabezado y los avisos de sesión de React llevan a las pantallas nuevas.
- **Cambia:** las fotos de perfil aceptan hasta 5 MB, también en EJS, y cada ingreso crea una sesión nueva.
- **No cambia:** las pantallas EJS, que comparten la sesión, ni la base de datos.

## Seguridad del ingreso

- **Cambia:** después de 5 intentos fallidos por cuenta e IP, o 30 por IP, el ingreso responde `429` durante un máximo de 15 minutos.
- **Cambia:** al cambiar la clave se cierran las sesiones de los demás dispositivos.
- **Cambia:** cambiar el email ya no anula "Recordarme", porque la cookie dejó de guardarlo.
- **Al actualizar:** quienes usaban "Recordarme" tienen que ingresar una vez más.
- **Riesgo:** los intentos se guardan en memoria y se pierden al reiniciar. Detrás de un proxy hay que configurar `trust proxy`; si no, todos los clientes comparten el límite por IP.

## Etapa 4: compras y administración en React

- **Antes de usarla:** ejecutar `db/estados-pedido.sql` una vez. Sin la columna nueva se puede comprar, pero no ver las compras en React.
- **Se agrega:** `/catalogo/compras`, `/catalogo/usuarios`, `/catalogo/producto-nuevo`, la edición de productos y sus endpoints.
- **Cambia:** las validaciones de productos son más estrictas, también en EJS. Las fotos aceptan hasta 5 MB y son obligatorias al crear.
- **No cambia:** `/api/products`, `/api/users` ni `/api/purchases`, que usa el dashboard.
- **Datos:** las compras anteriores quedan como "pendiente" y hay que actualizarlas a mano.
- **Riesgo:** si un administrador edita un producto mientras alguien lo compra, el stock guardado puede quedar desactualizado.

## Etapa 5: retiro de EJS

- **Cambia:** `/` y las direcciones anteriores redirigen a `/catalogo/`. Los formularios anteriores ya no existen.
- **Cambia:** hay que ejecutar `npm run build` antes de iniciar el servidor; sin el build no hay tienda.
- **Cambia:** `PUT /api/productos/:id` exige `stockVisto`.
- **No cambia:** `/api/products`, `/api/users` ni `/api/purchases`, que siguen hasta adaptar el dashboard. La base tampoco cambia.
