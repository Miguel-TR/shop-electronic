const express = require('express');
const apiAdminMiddleware = require('../../src/middlewares/apiAdminMiddleware');
const { comprar, listarCompras, obtenerCompra, cambiarEstado } = require('../servicios/compras');
const { leerId, validarEntero } = require('../servicios/pedidos');
const responder = require('./responder');

const router = express.Router();

router.post('/', responder('No pudimos procesar la compra', async (req, res) => {
    const total = validarEntero(req.body.total, { minimo: 0, maximo: Number.MAX_SAFE_INTEGER, mensaje: 'El total no es valido' });
    res.status(201).json(await comprar(req.session, total));
}));

const leerCompra = (req) => leerId(req.params.id, 'La compra no es valida');

router.get('/', responder('No pudimos cargar las compras', async (req, res) => {
    res.json(await listarCompras(req.session.userLogin, req.query.estado));
}));

router.get('/:id', responder('No pudimos cargar la compra', async (req, res) => {
    res.json(await obtenerCompra(req.session.userLogin, leerCompra(req)));
}));

router.put('/:id/estado', apiAdminMiddleware, responder('No pudimos cambiar el estado', async (req, res) => {
    res.json(await cambiarEstado(req.session.userLogin, leerCompra(req), req.body.estado));
}));

module.exports = router;
