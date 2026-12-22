const express = require('express');
const { obtenerCarrito, agregarProducto, cambiarCantidad, quitarProducto, vaciarCarrito } = require('../servicios/carrito');
const { leerCantidad, leerId, validarEntero } = require('../servicios/pedidos');
const responder = require('./responder');

const router = express.Router();
const FALLA = 'No pudimos actualizar el carrito';

router.get('/', responder('No pudimos cargar el carrito', async (req, res) => {
    res.json(await obtenerCarrito(req.session));
}));

router.post('/', responder(FALLA, async (req, res) => {
    const id = validarEntero(req.body.productoId, { mensaje: 'El producto no es valido' });
    res.json(await agregarProducto(req.session, id, leerCantidad(req.body.cantidad)));
}));

router.put('/:id', responder(FALLA, async (req, res) => {
    res.json(await cambiarCantidad(req.session, leerId(req.params.id), leerCantidad(req.body.cantidad)));
}));

router.delete('/:id', responder(FALLA, async (req, res) => {
    res.json(await quitarProducto(req.session, leerId(req.params.id)));
}));

router.delete('/', responder(FALLA, async (req, res) => {
    res.json(await vaciarCarrito(req.session));
}));

module.exports = router;
