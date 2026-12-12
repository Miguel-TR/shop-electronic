const db = require('../../database/models');

module.exports = {
    list: async (req, res) => {
        try {
            const products = await db.Product.findAll({ include: ['categories', 'brands'] });
            const categories = await db.Category.findAll();

            const countByCategory = categories.reduce((acc, c) => {
                acc[c.name] = products.filter(p => p.id_category === c.id).length;
                return acc;
            }, {});

            const productsList = products.map(p => ({
                id: p.id,
                name: p.title,
                description: p.description,
                categories: p.categories ? [p.categories.name] : [],
                detail: `/products/detail/${p.id}`
            }));

            res.json({
                count: products.length,
                countByCategory,
                products: productsList,
                status: 200
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Error al obtener los productos' });
        }
    },

    detail: async (req, res) => {
        try {
            const product = await db.Product.findByPk(req.params.id, { include: ['categories', 'brands'] });
            if (!product) {
                return res.status(404).json({ error: 'Producto no encontrado' });
            }
            res.json({
                id: product.id,
                name: product.title,
                description: product.description,
                price: Number(product.price),
                discount: product.discount,
                warranty: product.warranty,
                stock: product.stock,
                specifications: product.specifications,
                brand: product.brands ? product.brands.name : null,
                categories: product.categories ? [product.categories.name] : [],
                image: `/img/${product.image}`,
                status: 200
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Error al obtener el producto' });
        }
    }
};
