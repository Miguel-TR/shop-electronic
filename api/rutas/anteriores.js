const express = require('express');

const router = express.Router();
const conId = (req, armar) => (/^\d+$/.test(req.params.id) ? armar(req.params.id) : '/catalogo/');

// enlaces guardados de cuando la tienda estaba en EJS
const DESTINOS = {
    '/': () => '/catalogo/',
    '/products': () => '/catalogo/',
    '/products/search': (req) => `/catalogo/?busqueda=${encodeURIComponent(String(req.query.search || ''))}`,
    '/products/filter/:id': (req) => conId(req, (id) => `/catalogo/?categoria=${id}`),
    '/products/detail/:id': (req) => conId(req, (id) => `/catalogo/producto/${id}`),
    '/products/edit/:id': (req) => conId(req, (id) => `/catalogo/producto/${id}/editar`),
    '/products/create': () => '/catalogo/producto-nuevo',
    '/carrito': () => '/catalogo/carrito',
    '/carrito/:id': (req) => conId(req, (id) => `/catalogo/compras/${id}`),
    '/login': () => '/catalogo/login',
    '/register': () => '/catalogo/registro',
    '/userDetail': () => '/catalogo/perfil',
    '/editUser': () => '/catalogo/perfil',
    '/editUserPass': () => '/catalogo/perfil',
    '/userList': () => '/catalogo/usuarios',
    '/about': () => '/catalogo/nosotros',
    '/contact': () => '/catalogo/contacto',
    '/creditos': () => '/catalogo/creditos'
};

Object.entries(DESTINOS).forEach(([ruta, destino]) => router.get(ruta, (req, res) => res.redirect(destino(req))));

module.exports = router;
