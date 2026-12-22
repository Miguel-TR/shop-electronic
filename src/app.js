// ************ Require's ************
require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const path = require('path');
const methodOverride = require('method-override');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const homeRouter = require('./routes/homeRoutes');
const productRoute = require('./routes/productRoutes');
const productCartRoute = require('./routes/productCartRoutes');
const aboutRoute = require('./routes/aboutRoutes');
const userRoute = require('./routes/userRoutes');
const contactRoute = require('./routes/contactRoutes');
const purchaseRoute = require('./routes/purchase');
const purchaseRoutesAPI = require('./routes/api/purchaseRoutes');
const productRoutesAPIs = require('./routes/api/productRoutes');
const userRoutesAPIs = require('./routes/api/userRoutes');
const apiAdminMiddleware = require('./middlewares/apiAdminMiddleware');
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
    '/catalogo/registro', '/catalogo/perfil', '/catalogo/compras', '/catalogo/compras/:id', '/catalogo/usuarios'
], (req, res) => {
    res.sendFile(path.join(__dirname, '../web/dist/index.html'));
});
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(cookieParser(SECRET));
app.use(session({
    secret: SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { sameSite: 'lax' }
}));
app.use(sessionUser);

app.locals.categoriasTienda = ['Cascos', 'Indumentaria', 'Luces', 'Bolsos'].map((nombre, i) => ({ id: i + 1, nombre }));

// TEMPLATE ENGINE
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, './views'));

// ROUTES
app.use('/', homeRouter);
app.use('/products', productRoute);
app.use('/', productCartRoute);
app.use('/', aboutRoute);
app.use('/', userRoute);
app.use('/', contactRoute);
app.use('/carrito', purchaseRoute);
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
    res.status(404).send('Pagina no encontrada');
});

app.use((error, req, res, next) => {
    if (error.code !== 'LIMIT_FILE_SIZE') {
        return next(error);
    }
    const mensaje = 'La imagen no puede superar los 5 MB';
    res.status(400);
    return req.originalUrl.startsWith('/api/') ? res.json({ error: mensaje, campos: { img: mensaje } }) : res.send(mensaje);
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
