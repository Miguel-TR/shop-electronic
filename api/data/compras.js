const { sequelize } = require('../../src/database/models');

const enTransaccion = (accion) => sequelize.transaction(accion);

async function crearCompra(usuarioId, total, transaction) {
    const [id] = await sequelize.query('INSERT INTO purchases (id_user, total) VALUES ($1, $2)', {
        bind: [usuarioId, total],
        type: sequelize.QueryTypes.INSERT,
        transaction
    });
    return id;
}

function agregarItem({ compraId, productoId, cantidad, subtotal }, transaction) {
    return sequelize.query('INSERT INTO product_purchase (id_purchase, id_product, amount, subtotal) VALUES ($1, $2, $3, $4)', {
        bind: [compraId, productoId, cantidad, subtotal],
        type: sequelize.QueryTypes.INSERT,
        transaction
    });
}

const COMPRA = `
    SELECT c.id, c.total, c.estado, c.created_at, u.firstname, u.lastname, u.email, u.phone,
           (SELECT SUM(i.amount) FROM product_purchase i WHERE i.id_purchase = c.id) AS cantidad
    FROM purchases c
    JOIN users u ON u.id = c.id_user`;

// usuarioId null trae las compras de todos: solo para administradores
function buscarCompras({ usuarioId, estado }) {
    return sequelize.query(`${COMPRA} WHERE ($1 IS NULL OR c.id_user = $1) AND ($2 IS NULL OR c.estado = $2) ORDER BY c.id DESC`, {
        bind: [usuarioId, estado],
        type: sequelize.QueryTypes.SELECT
    });
}

async function buscarCompra(id, usuarioId) {
    const [compra] = await sequelize.query(`${COMPRA} WHERE c.id = $1 AND ($2 IS NULL OR c.id_user = $2)`, {
        bind: [id, usuarioId],
        type: sequelize.QueryTypes.SELECT
    });
    return compra;
}

function buscarItems(compraId, transaction) {
    return sequelize.query(`
        SELECT p.id, p.title, p.image, i.amount, i.subtotal
        FROM product_purchase i
        JOIN products p ON p.id = i.id_product
        WHERE i.id_purchase = $1
        ORDER BY p.id`, { bind: [compraId], type: sequelize.QueryTypes.SELECT, transaction });
}

async function bloquearCompra(id, transaction) {
    const [compra] = await sequelize.query('SELECT id, estado FROM purchases WHERE id = $1 FOR UPDATE', {
        bind: [id],
        type: sequelize.QueryTypes.SELECT,
        transaction
    });
    return compra;
}

function guardarEstado(id, estado, transaction) {
    return sequelize.query('UPDATE purchases SET estado = $1 WHERE id = $2', {
        bind: [estado, id],
        type: sequelize.QueryTypes.UPDATE,
        transaction
    });
}

module.exports = {
    enTransaccion, crearCompra, agregarItem, buscarCompras, buscarCompra, buscarItems, bloquearCompra, guardarEstado
};
