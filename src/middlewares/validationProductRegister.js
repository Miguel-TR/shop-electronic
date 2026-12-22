const { check, validationResult } = require('express-validator');
const db = require("../database/models");
const { opcionesProducto } = require('../services/opciones');
const { precioFinal } = require('../services/catalogo');
const descartarImagen = require('./descartarImagen');

const TITULO_REPETIDO = 'Ya existe un producto con ese titulo';

const existeOpcion = (lista, mensaje) => async (id) => {
    const opciones = await opcionesProducto();
    if (!opciones[lista].some((opcion) => opcion.id === Number(id))) {
        throw new Error(mensaje);
    }
};

const validations = [
    check('title')
        .isString().withMessage('Debes ingresar un titulo para el producto')
        .trim()
        .notEmpty().withMessage('Debes ingresar un titulo para el producto')
        .isLength({ min: 5 }).withMessage('El titulo debe tener al menos 5 caracteres')
        .isLength({ max: 50 }).withMessage('El titulo no puede superar los 50 caracteres')
        .bail()
        .custom(async (title, { req }) => {
            const existente = await db.Product.findOne({ where: { title } });
            if (existente && existente.id !== Number(req.params.id)) {
                throw new Error(TITULO_REPETIDO);
            }
        }),
    check('description')
        .isString().withMessage('Debes ingresar una descripcion para el producto')
        .trim()
        .notEmpty().withMessage('Debes ingresar una descripcion para el producto')
        .isLength({ min: 20 }).withMessage('La descripcion debe tener al menos 20 caracteres')
        .isLength({ max: 200 }).withMessage('La descripcion no puede superar los 200 caracteres'),
    check('price').isInt({ min: 1, max: 99999999 }).withMessage('El precio debe ser un numero entero mayor a 0'),
    check('discount').optional({ values: 'falsy' }).isInt({ min: 0, max: 99 }).withMessage('El descuento debe estar entre 0 y 99')
        .bail()
        .custom((discount, { req: { body: { price } } }) => !(Number(price) > 0) || precioFinal({ price, discount }) > 0)
        .withMessage('Con ese descuento el producto quedaria gratis'),
    check('warranty').optional({ values: 'falsy' }).isInt({ min: 0, max: 999 }).withMessage('La garantia debe ser un numero entero de meses'),
    check('stock').isInt({ min: 0, max: 1000000 }).withMessage('Debes seleccionar un stock valido para el producto'),
    check('specifications')
        .isString().withMessage('Debes ingresar la especificacion para el producto')
        .trim()
        .notEmpty().withMessage('Debes ingresar la especificacion para el producto')
        .isLength({ max: 5000 }).withMessage('La especificacion no puede superar los 5000 caracteres'),
    check('category').isInt().withMessage('Debes seleccionar una categoria para el producto')
        .bail().custom(existeOpcion('categorias', 'La categoria no existe')),
    check('brand').isInt().withMessage('Debes seleccionar una marca para el producto')
        .bail().custom(existeOpcion('marcas', 'La marca no existe')),
    check('img')
        .custom((value, { req }) => {
            if (!req.file) {
                if (req.method === 'POST') {
                    throw new Error('Debes subir una foto del producto');
                }
                return true;
            }
            const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
            const fileExtension = require('path').extname(req.file.originalname).toLowerCase();
            if (!validExtensions.includes(fileExtension)) {
                throw new Error('La imagen debe ser un archivo valido (JPG, JPEG, PNG, GIF, WEBP)');
            }
            return true;
        }),
];

const validationErrors = async (req, res, next) => {
    const errors = validationResult(req);

    if (errors.isEmpty()) {
        return next();
    }
    descartarImagen(req);

    try {
        const data = { user: req.session.userLogin, errors: errors.mapped(), old: req.body, ...await opcionesProducto() };
        if (req.method !== 'PUT') {
            return res.status(422).render('crear-producto', { ...data, title: 'Crear producto' });
        }
        const product = await db.Product.findByPk(req.params.id);
        if (!product) {
            return res.status(404).send('Producto no encontrado');
        }
        res.status(422).render('editar-producto', { ...data, title: 'Editar producto', product, idFound: product });
    } catch (error) {
        console.error(error);
        res.status(500).send('Error al cargar el formulario');
    }
};

module.exports = { validations, validationErrors, TITULO_REPETIDO };
