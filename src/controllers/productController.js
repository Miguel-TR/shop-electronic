//CRUD-SQL
const db = require('../database/models');
const { Op } = require('sequelize');
const Products = db.Product;
const Categories = db.Category;
const { precioFinal, leerFiltros, aplicarFiltros, contarMarcas } = require('../services/catalogo');
const { opcionesProducto } = require('../services/opciones');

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

const listar = async (req, res, { titulo, where = {}, busqueda = '', categoria = null, portada = false }) => {
	const { error, filtros } = leerFiltros(req.query);
	if (error) {
		return res.status(400).json({ error });
	}
	try {
		const encontrados = await Products.findAll({
			include: [{ association: 'categories' }, { association: 'brands' }],
			where,
			order: [['id', 'ASC']]
		});
		res.render('home', {
			title: titulo,
			titulo,
			busqueda,
			categoria,
			portada: portada && !Object.keys(req.query).length,
			ruta: req.baseUrl + req.path,
			filtros,
			marcas: contarMarcas(encontrados),
			products: aplicarFiltros(encontrados, filtros),
			user: user(req),
			precioFinal,
			formatPrice: toThousand
		});
	} catch (error) {
		console.error(error);
		res.status(500).send('Error al cargar los productos');
	}
};

const controller = {
	index: (req, res) => listar(req, res, { titulo: 'Productos', portada: req.baseUrl === '' }),

	search: (req, res) => {
		const busqueda = String(req.query.search || '').trim();
		return listar(req, res, {
			titulo: busqueda ? `Resultados para "${busqueda}"` : 'Productos',
			busqueda,
			where: busqueda ? { title: { [Op.like]: `%${busqueda}%` } } : {}
		});
	},

	filterByCategory: async (req, res) => {
		if (!/^\d+$/.test(req.params.category)) {
			return res.status(400).json({ error: 'La categoria no es valida' });
		}
		try {
			const categoria = await Categories.findByPk(req.params.category);
			if (!categoria) {
				return res.status(404).send('Categoria no encontrada');
			}
			await listar(req, res, { titulo: categoria.name, categoria: categoria.id, where: { id_category: categoria.id } });
		} catch (error) {
			console.error(error);
			res.status(500).send('Error al filtrar productos');
		}
	},

	create: async (req, res) => {
		try {
			res.render('crear-producto', {
				title: 'Crear producto',
				user: user(req),
				old: {},
				errors: {},
				...await opcionesProducto()
			});
		} catch (error) {
			console.error(error);
			res.status(500).send('Error al cargar el formulario');
		}
	},

	store: (req, res) => {
		db.Product.create({
			title: req.body.title,
			image: req.file.filename,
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
			res.render('productDetail', {
				title: product.title,
				products: product,
				user: user(req),
				finalPrice: precioFinal(product),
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
				...await opcionesProducto()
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
			if (error.name === 'SequelizeForeignKeyConstraintError') {
				return res.status(409).send('El producto tiene ventas y no se puede eliminar. Dejalo con stock 0 para que no se venda.');
			}
			console.error(error);
			res.status(500).send('Error al eliminar el producto');
		}
	}
}

module.exports = controller;
