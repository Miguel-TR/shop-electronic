const express = require('express');
const apiAdminMiddleware = require('../../src/middlewares/apiAdminMiddleware');
const subirImagen = require('../../src/middlewares/userAvatar');
const descartarImagen = require('../../src/middlewares/descartarImagen');
const { inputsValues } = require('../../src/middlewares/validateRegister');
const { leerId } = require('../servicios/pedidos');
const { cambiarRol, listarUsuarios, registrar } = require('../servicios/usuarios');
const responder = require('./responder');
const validar = require('./validar');

const router = express.Router();

router.post('/', subirImagen.single('img'), inputsValues, validar, responder('No pudimos crear la cuenta', async (req, res) => {
    try {
        const { email } = await registrar(req.body, req.file);
        res.status(201).json({ email });
    } catch (error) {
        descartarImagen(req);
        throw error;
    }
}));

router.get('/', apiAdminMiddleware, responder('No pudimos cargar los usuarios', async (req, res) => {
    res.json(await listarUsuarios());
}));

router.put('/:id/rol', apiAdminMiddleware, responder('No pudimos cambiar el rol', async (req, res) => {
    res.json(await cambiarRol(req.session.userLogin.id, leerId(req.params.id, 'El usuario no es valido'), req.body.rol));
}));

module.exports = router;
