const { body, validationResult } = require('express-validator');
const { compareSync } = require('bcryptjs');
const { reglasClave } = require('./validateRegister');

const validacionesClave = [
    body('passwordOld')
        .isString().withMessage('Debes ingresar tu contraseña actual').bail()
        .custom((value, { req }) => {
            if (!compareSync(value, req.session.userLogin.password_user)) {
                throw new Error('La contraseña actual no es correcta');
            }
            return true;
        }),
    reglasClave('passwordNew').isString().withMessage('La contraseña no es válida'),
    body('passwordConfirmation')
        .custom((value, { req }) => value === req.body.passwordNew)
        .withMessage('La contraseña no coincide')
];

const erroresClave = (req, res, next) => {
    const errors = validationResult(req);
    if (errors.isEmpty()) {
        return next();
    }
    res.status(400).render('edit-user-pass', {
        title: 'Cambiar contraseña',
        user: req.session.userLogin,
        errors: errors.mapped()
    });
};

module.exports = { validacionesClave, erroresClave };
