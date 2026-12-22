const express = require('express');
const subirImagen = require('../../src/middlewares/userAvatar');
const descartarImagen = require('../../src/middlewares/descartarImagen');
const { inputsValues } = require('../../src/middlewares/validateRegister');
const { registrar } = require('../servicios/usuarios');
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

module.exports = router;
