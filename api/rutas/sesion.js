const express = require('express');
const { iniciarSesion, recordar } = require('../../src/services/sesion');
const { olvidarIntentos } = require('../../src/services/intentos');
const limitarIngresos = require('../../src/middlewares/limitarIngresos');
const { verificarCredenciales } = require('../servicios/usuarios');
const responder = require('./responder');

const router = express.Router();

const aSesion = (usuario, cantidadCarrito = 0) => ({
    usuario: usuario && { nombre: usuario.firstName, esAdmin: Number(usuario.rol) === 1 },
    cantidadCarrito
});

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

router.get('/', (req, res) => res.json(aSesion(res.locals.user, res.locals.cantidadCarrito)));

router.post('/', limitarIngresos((req, res, error) => res.json({ error })), responder('No pudimos iniciar la sesion', async (req, res) => {
    const usuario = await verificarCredenciales(req.body);
    await iniciarSesion(req, usuario);
    olvidarIntentos(req.ip, req.body.email);
    if (req.body.recordarme === true) {
        recordar(res, usuario);
    }
    res.json(aSesion(usuario));
}));

router.delete('/', (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            console.error(error);
            return res.status(500).json({ error: 'No pudimos cerrar la sesion' });
        }
        res.clearCookie('user');
        res.json(aSesion(null));
    });
});

module.exports = router;
