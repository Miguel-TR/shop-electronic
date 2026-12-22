const { registrarIntento } = require('../services/intentos');

const limitarIngresos = (rechazar) => (req, res, next) => {
    const espera = registrarIntento(req.ip, req.body.email);
    if (!espera) {
        return next();
    }
    res.set('Retry-After', String(espera)).status(429);
    rechazar(req, res, `Demasiados intentos. Proba de nuevo en ${Math.ceil(espera / 60)} minutos.`);
};

module.exports = limitarIngresos;
