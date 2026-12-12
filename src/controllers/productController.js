//CRUD-SQL
const db = require('../database/models');
const { Op } = require('sequelize');
const Products = db.Product;
const Brands = db.Brand;
const Categories = db.Category;

const user = (req) => req.session.userLogin || null;

const toThousand = n => Number(n).toLocaleString('es-AR');

const oldFromProduct = (p) => ({
    title: p.title,
    description: p.description,
    price: p.price,
    discount: p.discount ?? '',
    warranty: p.warranty ?? '',
    stock: p.stock,
    specifications: p.specifications,
    brand: p.id_brand,
    category: p.id_category
});

const renderFormError = (res, title, data) => res.status(422).render(data.view, {
    title,
    user: data.user,
    errors: data.errors,
    old: data.old,
    product: data.product || null
});

const controller = {
	index: (req, res) => {
		Products
			.findAll({
				include: [{ association: 'categories' }, { association: 'brands' }],
				order: [['id', 'ASC']]
			})
			.then(products => {
				return res.render('home', {
					title: 'Inicio',
					products,
					user: user(req),
					formatPrice: toThousand
				});
			})
			.catch(error => {
				console.error(error);
				res.status(500).send('Error al cargar los productos');
			});
	},

	search: (req, res) => {
		const term = (req.query.search || '').trim();
		const where = term ? { title: { [Op.like]: `%${term}%` } } : {};
		Products.findAll({
			include: [{ association: 'categories' }, { association: 'brands' }],
			where,
			order: [['id', 'ASC']]
		})
			.then(products => {
				res.render('home', { title: 'Busqueda', products, user: user(req), formatPrice: toThousand });
			})
			.catch(error => {
				console.error(error);
				res.status(500).send('Error en la busqueda');
			});
	},

	filterByCategory: (req, res) => {
		Products.findAll({
			include: [{ association: 'categories' }, { association: 'brands' }],
			where: { id_category: req.params.category },
			order: [['id', 'ASC']]
		})
			.then(products => {
				res.render('home', { title: 'Productos', products, user: user(req), formatPrice: toThousand });
			})
			.catch(error => {
				console.error(error);
				res.status(500).send('Error al filtrar productos');
			});
	},

	create: (req, res) => {
		res.render('crear-producto', {
			title: 'Crear producto',
			user: user(req),
			old: {},
			errors: {},
			product: null
		});
	},

	store: (req, res) => {
		db.Product.create({
			title: req.body.title,
			image: req.file ? req.file.filename : 'default-image.png',
			description: req.body.description,
			price: req.body.price,
			discount: req.body.discount || null,
			warranty: req.body.warranty || null,
			stock: req.body.stock,
			specifications: req.body.specifications,
			id_brand: req.body.brand,
			id_category: req.body.category,
		})
			.then(() => res.redirect('/'))
			.catch(error => {
				console.error(error);
				res.status(500).send('Hubo un error al crear el producto');
			});
	},

	detail: async (req, res) => {
		try {
			const product = await Products.findByPk(req.params.id, {
				include: [{ association: 'categories' }, { association: 'brands' }]
			});
			if (!product) {
				return res.status(404).send('Producto no encontrado');
			}
			const discount = Number(product.discount) || 0;
			const finalPrice = Math.round(Number(product.price) * (1 - discount / 100));
			res.render('productDetail', {
				title: product.title,
				products: product,
				user: user(req),
				finalPrice,
				formatPrice: toThousand
			});
		} catch (error) {
			console.error(error);
			res.status(500).send('Error al cargar el producto');
		}
	},

	edit: async (req, res) => {
		try {
			const product = await Products.findByPk(req.params.id, {
				include: [{ association: 'categories' }, { association: 'brands' }]
			});
			if (!product) {
				return res.status(404).send('Producto no encontrado');
			}
			res.render('editar-producto', {
				title: 'Editar producto',
				user: user(req),
				old: oldFromProduct(product),
				errors: {},
				product,
				idFound: product,
				brandName: product.brands ? product.brands.name : '',
				categoryName: product.categories ? product.categories.name : ''
			});
		} catch (error) {
			console.error(error);
			res.status(500).send('Error al cargar el producto');
		}
	},

	update: (req, res) => {
		const updateProduct = {
			title: req.body.title,
			description: req.body.description,
			price: req.body.price,
			discount: req.body.discount || null,
			warranty: req.body.warranty || null,
			stock: req.body.stock,
			specifications: req.body.specifications,
			id_brand: req.body.brand,
			id_category: req.body.category,
		};
		if (req.file) {
			updateProduct.image = req.file.filename;
		}
		Products.update(updateProduct, {
			where: { id: req.params.id }
		})
			.then(([affected]) => {
				if (!affected) {
					return res.status(404).send('Producto no encontrado');
				}
				res.redirect("/products/detail/" + req.params.id);
			})
			.catch(error => {
				console.error(error);
				res.status(500).send('Error al actualizar el producto');
			});
	},

	destroy: async (req, res) => {
		try {
			const deleted = await Products.destroy({ where: { id: req.params.id } });
			if (!deleted) {
				return res.status(404).send('Producto no encontrado');
			}
			res.redirect('/');
		} catch (error) {
			console.error(error);
			res.status(500).send('Error al eliminar el producto');
		}
	}
}

module.exports = controller;
