const express = require('express');
const { comprar } = require('../servicios/compras');
const { validarEntero } = require('../servicios/pedidos');
const responder = require('./responder');

const router = express.Router();

router.post('/', responder('No pudimos procesar la compra', async (req, res) => {
    const total = validarEntero(req.body.total, { minimo: 0, maximo: Number.MAX_SAFE_INTEGER, mensaje: 'El total no es valido' });
    res.status(201).json(await comprar(req.session, total));
}));

module.exports = router;
