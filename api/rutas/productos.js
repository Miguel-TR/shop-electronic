const express = require('express');
const { leerConsulta, listarProductos, obtenerProducto } = require('../servicios/productos');
const { leerId } = require('../servicios/pedidos');
const responder = require('./responder');

const router = express.Router();

router.get('/', async (req, res) => {
    const { error, consulta } = leerConsulta(req.query);
    if (error) {
        return res.status(400).json({ error });
    }
    try {
        res.json(await listarProductos(consulta));
    } catch (fallo) {
        console.error(fallo);
        res.status(500).json({ error: 'No pudimos cargar los productos' });
    }
});

router.get('/:id', responder('No pudimos cargar el producto', async (req, res) => {
    res.json(await obtenerProducto(leerId(req.params.id)));
}));

module.exports = router;
