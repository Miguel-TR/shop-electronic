const db = require('../database/models');
const { precioFinal } = require('../services/catalogo');

const controller = {
    list: (req, res) => {
        db.Purchase.findAll({
            include: [{ model: db.Product, as: 'products' }],
            order: [['id', 'DESC']]
        })
            .then(purchases => res.json({ count: purchases.length, purchases }))
            .catch(error => {
                console.error(error);
                res.status(500).json({ error: 'Error al obtener las compras' });
            });
    },

    detail: async (req, res) => {
        try {
            const purchase = await db.Purchase.findByPk(req.params.id, {
                include: [{
                    model: db.Product,
                    as: 'products',
                    through: { attributes: ['amount', 'subtotal'] }
                }]
            });
            if (!purchase) {
                return res.status(404).send('Compra no encontrada');
            }
            const currentUser = req.session.userLogin;
            if (Number(currentUser.rol) !== 1 && Number(purchase.id_user) !== Number(currentUser.id)) {
                return res.status(403).send('No tenes permiso para ver esta compra');
            }
            res.render('purchases/purchaseDetail', {
                title: 'Detalle de compra',
                user: req.session.userLogin,
                purchase
            });
        } catch (error) {
            console.error(error);
            res.status(500).send('Error al obtener la compra');
        }
    },

    create: async (req, res) => {
        const user = req.session.userLogin;
        const cart = req.session.cart || {};
        const ids = Object.keys(cart).map(Number);
        if (!ids.length) {
            return res.redirect('/carrito');
        }

        try {
            const products = await db.Product.findAll({ where: { id: ids } });
            const items = ids.map(id => products.find(p => p.id === id)).filter(Boolean);
            if (items.length !== ids.length) {
                return res.status(400).send('Hay productos en el carrito que ya no existen');
            }
            const outOfStock = items.find(p => p.stock < cart[p.id]);
            if (outOfStock) {
                return res.status(400).send(`Stock insuficiente para ${outOfStock.title}`);
            }

            const total = items.reduce((acc, p) => acc + precioFinal(p) * cart[p.id], 0);

            await db.sequelize.transaction(async (t) => {
                const purchase = await db.Purchase.create({ id_user: user.id, total }, { transaction: t });
                for (const product of items) {
                    const quantity = cart[product.id];
                    await db.ProductPurchase.create({
                        id_purchase: purchase.id,
                        id_product: product.id,
                        amount: quantity,
                        subtotal: precioFinal(product) * quantity
                    }, { transaction: t });
                    await product.decrement('stock', { by: quantity, transaction: t });
                }
            });

            req.session.cart = {};
            res.redirect('/carrito?comprado=1');
        } catch (error) {
            console.error(error);
            res.status(500).send('Error al procesar la compra');
        }
    }
};

module.exports = controller;
