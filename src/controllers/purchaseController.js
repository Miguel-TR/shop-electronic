const db = require('../database/models');
const { comprar } = require('../../api/servicios/compras');
const { ErrorPedido } = require('../../api/servicios/pedidos');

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
                return res.status(404).send('Compra no encontrada');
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
        if (!Object.keys(req.session.cart || {}).length) {
            return res.redirect('/carrito');
        }
        try {
            await comprar(req.session);
            res.redirect('/carrito?comprado=1');
        } catch (error) {
            if (error instanceof ErrorPedido) {
                return res.status(error.estado).send(error.message);
            }
            console.error(error);
            res.status(500).send('Error al procesar la compra');
        }
    }
};

module.exports = controller;
