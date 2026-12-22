// ************ Require's ************
require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const path = require('path');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const purchaseRoutesAPI = require('./routes/api/purchaseRoutes');
const productRoutesAPIs = require('./routes/api/productRoutes');
const userRoutesAPIs = require('./routes/api/userRoutes');
const apiAdminMiddleware = require('./middlewares/apiAdminMiddleware');
const rutasAnteriores = require('../api/rutas/anteriores');
const rutasProductos = require('../api/rutas/productos');
const rutasSesion = require('../api/rutas/sesion');
const rutasCarrito = require('../api/rutas/carrito');
const rutasUsuarios = require('../api/rutas/usuarios');
const rutasPerfil = require('../api/rutas/perfil');
const rutasCompras = require('../api/rutas/compras');
const apiAuthMiddleware = require('./middlewares/apiAuthMiddleware');
const sessionUser = require('./middlewares/sessionUser');

// ************ express() ************
const app = express();
const PORT = process.env.PORT || 3030;
const DASHBOARD_URL = process.env.DASHBOARD_URL || 'http://localhost:5173';
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

app.use('/api', cors({ origin: DASHBOARD_URL, credentials: true }));
app.use(express.static(path.join(__dirname, '../public')));
app.use('/catalogo', express.static(path.join(__dirname, '../web/dist')));
app.get([
    '/catalogo/producto/:id', '/catalogo/producto/:id/editar', '/catalogo/producto-nuevo', '/catalogo/carrito', '/catalogo/login',
    '/catalogo/registro', '/catalogo/perfil', '/catalogo/compras', '/catalogo/compras/:id', '/catalogo/usuarios',
    '/catalogo/nosotros', '/catalogo/contacto', '/catalogo/creditos'
], (req, res) => {
    res.sendFile(path.join(__dirname, '../web/dist/index.html'));
});
app.use(express.json());
app.use(cookieParser(SECRET));
app.use(session({
    secret: SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { sameSite: 'lax' }
}));
app.use(sessionUser);

// ROUTES
app.use('/', rutasAnteriores);
app.use('/api/productos', rutasProductos);
app.use('/api/sesion', rutasSesion);
app.use('/api/carrito', apiAuthMiddleware, rutasCarrito);
app.use('/api/compras', apiAuthMiddleware, rutasCompras);
app.use('/api/usuarios', rutasUsuarios);
app.use('/api/perfil', apiAuthMiddleware, rutasPerfil);
app.use('/api/products', productRoutesAPIs);
app.use('/api/users', apiAdminMiddleware, userRoutesAPIs);
app.use('/api/purchases', apiAdminMiddleware, purchaseRoutesAPI);

app.use((req, res) => {
    res.status(404);
    return req.path.startsWith('/api/') ? res.json({ error: 'No encontrado' }) : res.send('Pagina no encontrada');
});

app.use((error, req, res, next) => {
    if (error.code !== 'LIMIT_FILE_SIZE') {
        return next(error);
    }
    const mensaje = 'La imagen no puede superar los 5 MB';
    res.status(400);
    return res.json({ error: mensaje, campos: { img: mensaje } });
});

app.use('/api', (error, req, res, next) => {
    if (error.status >= 400 && error.status < 500) {
        return res.status(error.status).json({ error: 'El pedido no se pudo leer' });
    }
    next(error);
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Servidor escuchando en el puerto ${PORT}`);
    });
}

module.exports = app;
