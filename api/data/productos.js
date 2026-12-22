const { sequelize } = require('../../src/database/models');

const CONSULTA = `
    SELECT p.id, p.title, p.image, p.price, p.discount, p.stock, p.id_brand,
           b.id AS \`brands.id\`, b.name AS \`brands.name\`
    FROM products p
    LEFT JOIN brands b ON b.id = p.id_brand
    WHERE ($1 IS NULL OR p.id_category = $1)
      AND p.title LIKE $2
    ORDER BY p.id`;

const escaparLike = (texto) => texto.replace(/[\\%_]/g, '\\$&');

function buscarProductos({ categoria, busqueda }) {
    return sequelize.query(CONSULTA, {
        bind: [categoria, `%${escaparLike(busqueda)}%`],
        type: sequelize.QueryTypes.SELECT,
        nest: true
    });
}

module.exports = { buscarProductos };
