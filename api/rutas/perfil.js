const express = require('express');
const subirImagen = require('../../src/middlewares/userAvatar');
const descartarImagen = require('../../src/middlewares/descartarImagen');
const { validacionesPerfil } = require('../../src/middlewares/validateProfile');
const { validacionesClave } = require('../../src/middlewares/validatePassword');
const { renovarClave } = require('../../src/services/sesion');
const { aPerfil, actualizarPerfil, cambiarClave } = require('../servicios/usuarios');
const responder = require('./responder');
const validar = require('./validar');

const router = express.Router();

router.get('/', (req, res) => res.json(aPerfil(req.session.userLogin)));

router.put('/', subirImagen.single('img'), validacionesPerfil, validar, responder('No pudimos guardar tus datos', async (req, res) => {
    try {
        const usuario = await actualizarPerfil(req.session.userLogin.id, req.body, req.file);
        req.session.userLogin = usuario;
        res.json(aPerfil(usuario));
    } catch (error) {
        descartarImagen(req);
        throw error;
    }
}));

router.put('/clave', validacionesClave, validar, responder('No pudimos cambiar la contraseña', async (req, res) => {
    renovarClave(req, res, await cambiarClave(req.session.userLogin.id, req.body.passwordNew));
    res.json({ ok: true });
}));

module.exports = router;
