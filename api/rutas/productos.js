const express = require('express');
const apiAdminMiddleware = require('../../src/middlewares/apiAdminMiddleware');
const descartarImagen = require('../../src/middlewares/descartarImagen');
const subirImagen = require('../../src/middlewares/productImage');
const { validations } = require('../../src/middlewares/validationProductRegister');
const {
    leerConsulta, listarProductos, obtenerProducto, obtenerOpciones, guardarProducto, eliminarProducto
} = require('../servicios/productos');
const { ErrorPedido, leerId } = require('../servicios/pedidos');
const responder = require('./responder');
const validar = require('./validar');

const router = express.Router();
const formulario = [apiAdminMiddleware, subirImagen.single('img'), validations, validar];

const guardar = (estado) => responder('No pudimos guardar el producto', async (req, res) => {
    try {
        const id = req.params.id && leerId(req.params.id);
        res.status(estado).json(await guardarProducto(id, req.body, req.file));
    } catch (error) {
        descartarImagen(req);
        throw error;
    }
});

router.get('/', responder('No pudimos cargar los productos', async (req, res) => {
    const { error, consulta } = leerConsulta(req.query);
    if (error) {
        throw new ErrorPedido(400, error);
    }
    res.json(await listarProductos(consulta));
}));

router.get('/opciones', apiAdminMiddleware, responder('No pudimos cargar las opciones', async (req, res) => {
    res.json(await obtenerOpciones());
}));

router.get('/:id', responder('No pudimos cargar el producto', async (req, res) => {
    res.json(await obtenerProducto(leerId(req.params.id)));
}));

router.post('/', formulario, guardar(201));
router.put('/:id', formulario, guardar(200));

router.delete('/:id', apiAdminMiddleware, responder('No pudimos eliminar el producto', async (req, res) => {
    await eliminarProducto(leerId(req.params.id));
    res.json({ ok: true });
}));

module.exports = router;
