const { check, validationResult } = require('express-validator');
const db = require("../database/models");
const descartarImagen = require('./descartarImagen');

const validations = [
    check('title')
        .notEmpty().withMessage('Debes ingresar un titulo para el producto')
        .isLength({ min: 5 }).withMessage('El titulo debe tener al menos 5 caracteres'),
    check('description')
        .notEmpty().withMessage('Debes ingresar una descripcion para el producto')
        .isLength({ min: 20 }).withMessage('La descripcion debe tener al menos 20 caracteres'),
    check('price').isFloat({ min: 0 }).withMessage('Debes ingresar un precio base valido para el producto'),
    check('discount').optional({ nullable: true }).isFloat({ min: 0, max: 99 }).withMessage('El descuento debe estar entre 0 y 99'),
    check('warranty').optional({ nullable: true }).isInt({ min: 0 }).withMessage('La garantia debe ser un numero entero'),
    check('stock').isInt({ min: 0 }).withMessage('Debes seleccionar un stock valido para el producto'),
    check('specifications').notEmpty().withMessage('Debes ingresar la especificacion para el producto'),
    check('category').isInt().withMessage('Debes seleccionar una categoria para el producto'),
    check('brand').isInt().withMessage('Debes seleccionar una marca para el producto'),
    check('img')
        .custom((value, { req }) => {
            if (!req.file) {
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

const validationErrors = (req, res, next) => {
    const errors = validationResult(req);

    if (errors.isEmpty()) {
        return next();
    }
    descartarImagen(req);

    const data = {
        title: req.method === 'PUT' ? 'Editar producto' : 'Crear producto',
        user: req.session.userLogin,
        errors: errors.mapped(),
        old: req.body,
        product: null
    };

    if (req.method !== 'PUT') {
        return res.status(422).render('crear-producto', data);
    }

    db.Product.findByPk(req.params.id, { include: ['brands', 'categories'] })
        .then(product => {
            if (!product) {
                return res.status(404).send('Producto no encontrado');
            }
            res.status(422).render('editar-producto', {
                ...data,
                idFound: product,
                brandName: product.brands ? product.brands.name : '',
                categoryName: product.categories ? product.categories.name : '',
                product
            });
        })
        .catch(() => res.status(500).send('Error al cargar el producto'));
};

module.exports = { validations, validationErrors };
