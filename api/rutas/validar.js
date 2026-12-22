const { validationResult } = require('express-validator');
const { EMAIL_REPETIDO } = require('../../src/middlewares/validateRegister');
const { TITULO_REPETIDO } = require('../../src/middlewares/validationProductRegister');
const descartarImagen = require('../../src/middlewares/descartarImagen');

const REPETIDOS = [EMAIL_REPETIDO, TITULO_REPETIDO];

function validar(req, res, next) {
    const errores = Object.entries(validationResult(req).mapped());
    if (!errores.length) {
        return next();
    }
    descartarImagen(req);
    const campos = Object.fromEntries(errores.map(([campo, { msg }]) => [campo, msg]));
    const [[, { msg }]] = errores;
    const soloRepetido = errores.length === 1 && REPETIDOS.includes(msg);
    res.status(soloRepetido ? 409 : 400).json({ error: soloRepetido ? msg : 'Revisa los datos marcados', campos });
}

module.exports = validar;
