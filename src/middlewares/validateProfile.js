const { validationResult } = require('express-validator');
const { reglasPerfil } = require('./validateRegister');
const descartarImagen = require('./descartarImagen');

const validacionesPerfil = reglasPerfil((req) => req.session.userLogin.id);

const erroresPerfil = (req, res, next) => {
    const errors = validationResult(req);
    if (errors.isEmpty()) {
        return next();
    }
    descartarImagen(req);
    res.status(400).render('edit-user', {
        title: 'Editar perfil',
        user: req.session.userLogin,
        old: req.body,
        errors: errors.mapped()
    });
};

module.exports = { validacionesPerfil, erroresPerfil };
