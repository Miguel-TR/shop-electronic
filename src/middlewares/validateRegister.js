const { check, validationResult  } = require('express-validator');
const db = require("../database/models");
const descartarImagen = require('./descartarImagen');

const EMAIL_REPETIDO = 'Este correo electrónico ya está registrado';

const reglasClave = (campo) => check(campo)
    .isString().withMessage('Debes ingresar una contraseña')
    .notEmpty().withMessage('Debes ingresar una contraseña')
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres')
    .matches(/[A-Z]/).withMessage('La contraseña debe contener al menos una letra mayúscula')
    .matches(/[a-z]/).withMessage('La contraseña debe contener al menos una letra minúscula')
    .matches(/\d/).withMessage('La contraseña debe contener al menos un número')
    .matches(/[@$!%*?&]/).withMessage('La contraseña debe contener al menos un carácter especial (@, $, !, %, *, ?, &)');

const reglasPerfil = (idPropio = () => null) => [
    check('nombre')
        .isString().withMessage('Debes ingresar tu nombre')
        .trim()
        .notEmpty().withMessage('Debes ingresar tu nombre')
        .isLength({ min: 2, max: 50 }).withMessage('El nombre debe tener entre 2 y 50 caracteres'),
    check('apellido')
        .isString().withMessage('Debes ingresar tu apellido')
        .trim()
        .notEmpty().withMessage('Debes ingresar tu apellido')
        .isLength({ min: 2, max: 50 }).withMessage('El apellido debe tener entre 2 y 50 caracteres'),
    check('email')
        .isString().withMessage('Debes ingresar tu email')
        .trim()
        .notEmpty().withMessage('Debes ingresar tu email')
        .isEmail().withMessage('Debes ingresar un correo electrónico válido')
        .isLength({ max: 50 }).withMessage('El correo electrónico no puede superar los 50 caracteres')
        .bail()
        .custom(async (email, { req }) => {
            const existente = await db.User.findOne({ where: { email } });
            if (existente && existente.id !== idPropio(req)) {
                throw new Error(EMAIL_REPETIDO);
            }
        }),
    check('telefono')
        .isString().withMessage('El número de teléfono es obligatorio')
        .notEmpty().withMessage('El número de teléfono es obligatorio')
        .matches(/^\d{8,10}$/).withMessage('El número de teléfono debe tener entre 8 y 10 dígitos'),
    check('img')
        .custom((value, { req }) => {
            if (!req.file) {
                return true;
            }
            const validExtensions = ['.jpg', '.jpeg', '.png', '.gif'];
            const fileExtension = require('path').extname(req.file.originalname).toLowerCase();
            if (!validExtensions.includes(fileExtension)) {
                throw new Error('La imagen debe ser un archivo válido (JPG, JPEG, PNG, GIF)');
            }
            return true;
        })
];

const inputsValues = [
    ...reglasPerfil(),
    reglasClave('password'),
    check('passwordConfirmation')
        .notEmpty().withMessage('Debes confirmar tu contraseña')
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error('La contraseña no coincide');
            }
            return true;
        })
];

const validationErrors = ( req, res, next ) => {
    const errors = validationResult(req);

    if(errors.isEmpty()){
        return next()
    }
    descartarImagen(req);

    res.render('register', {
        old: req.body,
        title: 'Crear Cuenta',
        errors: errors.mapped() 
    })
}
module.exports = { inputsValues, validationErrors, reglasClave, reglasPerfil, EMAIL_REPETIDO }
