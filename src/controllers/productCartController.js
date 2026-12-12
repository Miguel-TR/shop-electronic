const db = require('../database/models');

function unitPrice(product) {
    const price = Number(product.price);
    const discount = Number(product.discount) || 0;
    return Math.round(price * (1 - discount / 100));
}

function getCart(req) {
    return req.session.cart || {};
}

function setCart(req, cart) {
    req.session.cart = cart;
}

const controller = {
    show: async (req, res) => {
        const ids = Object.keys(getCart(req)).map(Number);
        let items = [];
        if (ids.length) {
            const products = await db.Product.findAll({ where: { id: ids } });
            items = ids.map(id => products.find(p => p.id === id)).filter(Boolean).map(p => {
                const quantity = getCart(req)[p.id];
                const price = unitPrice(p);
                return { product: p, quantity, price, subtotal: price * quantity };
            });
        }
        const total = items.reduce((acc, i) => acc + i.subtotal, 0);
        res.render('productCart', {
            title: 'Carrito de compras',
            user: req.session.userLogin,
            items,
            total,
            formatPrice: (n) => Number(n).toLocaleString('es-AR'),
            comprado: req.query.comprado === '1'
        });
    },

    add: async (req, res) => {
        const product = await db.Product.findByPk(req.params.id);
        if (!product) {
            return res.status(404).send('Producto no encontrado');
        }
        const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1);
        if (quantity > product.stock) {
            return res.status(400).send(`Stock insuficiente. Quedan ${product.stock} unidades.`);
        }
        const cart = getCart(req);
        const current = cart[product.id] || 0;
        if (current + quantity > product.stock) {
            return res.status(400).send(`Stock insuficiente. Quedan ${product.stock} unidades.`);
        }
        cart[product.id] = current + quantity;
        setCart(req, cart);

        if (req.body.redirect === 'detail') {
            return res.redirect(`/products/detail/${product.id}`);
        }
        res.redirect('/carrito');
    },

    update: (req, res) => {
        const cart = getCart(req);
        const id = req.params.id;
        if (!cart[id]) {
            return res.redirect('/carrito');
        }
        let quantity = parseInt(req.body.quantity, 10);
        if (isNaN(quantity) || quantity < 1) {
            delete cart[id];
        } else {
            cart[id] = quantity;
        }
        setCart(req, cart);
        res.redirect('/carrito');
    },

    remove: (req, res) => {
        const cart = getCart(req);
        delete cart[req.params.id];
        setCart(req, cart);
        res.redirect('/carrito');
    },

    clear: (req, res) => {
        setCart(req, {});
        res.redirect('/carrito');
    }
};

module.exports = { controller, unitPrice };
