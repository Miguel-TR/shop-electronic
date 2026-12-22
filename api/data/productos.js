const { sequelize } = require('../../src/database/models');

const CONSULTA = `
    SELECT p.id, p.title, p.image, p.price, p.discount, p.stock, p.id_brand,
           b.id AS \`brands.id\`, b.name AS \`brands.name\`
    FROM products p
    LEFT JOIN brands b ON b.id = p.id_brand
    WHERE ($1 IS NULL OR p.id_category = $1)
      AND p.title LIKE $2
    ORDER BY p.id`;

const CONSULTA_DETALLE = `
    SELECT p.id, p.title, p.image, p.description, p.price, p.discount, p.warranty, p.stock, p.specifications,
           b.name AS brand, c.id AS \`category.id\`, c.name AS \`category.name\`
    FROM products p
    LEFT JOIN brands b ON b.id = p.id_brand
    LEFT JOIN categories c ON c.id = p.id_category
    WHERE p.id = $1`;

const escaparLike = (texto) => texto.replace(/[\\%_]/g, '\\$&');

function buscarProductos({ categoria, busqueda }) {
    return sequelize.query(CONSULTA, {
        bind: [categoria, `%${escaparLike(busqueda)}%`],
        type: sequelize.QueryTypes.SELECT,
        nest: true
    });
}

async function buscarProducto(id) {
    const [producto] = await sequelize.query(CONSULTA_DETALLE, {
        bind: [id],
        type: sequelize.QueryTypes.SELECT,
        nest: true
    });
    return producto;
}

const listaParametros = (valores) => valores.map((_, i) => `$${i + 1}`).join(', ');

async function buscarPorIds(ids) {
    if (!ids.length) {
        return [];
    }
    return sequelize.query(
        `SELECT id, title, image, price, discount, stock FROM products WHERE id IN (${listaParametros(ids)}) ORDER BY id`,
        { bind: ids, type: sequelize.QueryTypes.SELECT }
    );
}

function bloquearPorIds(ids, transaction) {
    return sequelize.query(
        `SELECT id, title, price, discount, stock FROM products WHERE id IN (${listaParametros(ids)}) ORDER BY id FOR UPDATE`,
        { bind: ids, type: sequelize.QueryTypes.SELECT, transaction }
    );
}

function descontarStock(id, cantidad, transaction) {
    return sequelize.query('UPDATE products SET stock = stock - $1 WHERE id = $2', {
        bind: [cantidad, id],
        type: sequelize.QueryTypes.UPDATE,
        transaction
    });
}

module.exports = { buscarProductos, buscarProducto, buscarPorIds, bloquearPorIds, descontarStock };
