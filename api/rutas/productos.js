const express = require('express');
const { leerConsulta, listarProductos } = require('../servicios/productos');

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

module.exports = router;
