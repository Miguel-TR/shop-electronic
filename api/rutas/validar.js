const { validationResult } = require('express-validator');
const { EMAIL_REPETIDO } = require('../../src/middlewares/validateRegister');
const descartarImagen = require('../../src/middlewares/descartarImagen');

function validar(req, res, next) {
    const errores = Object.entries(validationResult(req).mapped());
    if (!errores.length) {
        return next();
    }
    descartarImagen(req);
    const campos = Object.fromEntries(errores.map(([campo, { msg }]) => [campo, msg]));
    const soloRepetido = errores.length === 1 && campos.email === EMAIL_REPETIDO;
    res.status(soloRepetido ? 409 : 400).json({ error: soloRepetido ? EMAIL_REPETIDO : 'Revisa los datos marcados', campos });
}

module.exports = validar;
