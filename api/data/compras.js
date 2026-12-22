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

module.exports = { enTransaccion, crearCompra, agregarItem };
