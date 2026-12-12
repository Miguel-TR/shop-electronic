const db = require('../../database/models');

const purchaseAPI = {
    list: async (req, res) => {
        try {
            const purchases = await db.Purchase.findAll({ order: [['id', 'DESC']] });
            const status = purchases.length ? 200 : 204;
            res.status(200).json({
                meta: {
                    status,
                    total: purchases.length,
                    url: 'api/purchases'
                },
                data: purchases.map(purchase => ({
                    id: purchase.id,
                    total: Number(purchase.total),
                    detail: 'api/purchases/' + purchase.id
                }))
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Error al obtener las compras' });
        }
    },

    detail: async (req, res) => {
        try {
            const purchase = await db.Purchase.findByPk(req.params.id, {
                include: [{ model: db.Product, as: 'products' }]
            });
            if (!purchase) {
                return res.status(404).json({ error: 'Compra no encontrada' });
            }
            res.json({
                id: purchase.id,
                total: Number(purchase.total),
                createdAt: purchase.createdAt,
                products: purchase.products.map(p => ({ id: p.id, name: p.title }))
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Error al obtener la compra' });
        }
    }
};

module.exports = purchaseAPI;
