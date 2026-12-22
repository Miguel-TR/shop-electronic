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
    SELECT p.id, p.title, p.image, p.description, p.price, p.discount, p.warranty, p.stock, p.specifications, p.id_brand,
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

const COLUMNAS = ['title', 'description', 'price', 'discount', 'warranty', 'stock', 'specifications', 'id_brand', 'id_category', 'image'];

async function crearProducto(producto) {
    const [id] = await sequelize.query(
        `INSERT INTO products (${COLUMNAS.join(', ')}) VALUES (${listaParametros(COLUMNAS)})`,
        { bind: COLUMNAS.map((columna) => producto[columna]), type: sequelize.QueryTypes.INSERT }
    );
    return id;
}

function actualizarProducto(id, producto, transaction) {
    const columnas = COLUMNAS.filter((columna) => producto[columna] !== undefined);
    return sequelize.query(
        `UPDATE products SET ${columnas.map((columna, i) => `${columna} = $${i + 1}`).join(', ')} WHERE id = $${columnas.length + 1}`,
        { bind: [...columnas.map((columna) => producto[columna]), id], type: sequelize.QueryTypes.UPDATE, transaction }
    );
}

const eliminarProducto = (id) => sequelize.query('DELETE FROM products WHERE id = $1', { bind: [id], type: sequelize.QueryTypes.RAW });

function reponerStock(id, cantidad, transaction) {
    return sequelize.query('UPDATE products SET stock = stock + $1 WHERE id = $2', {
        bind: [cantidad, id],
        type: sequelize.QueryTypes.UPDATE,
        transaction
    });
}

function descontarStock(id, cantidad, transaction) {
    return sequelize.query('UPDATE products SET stock = stock - $1 WHERE id = $2', {
        bind: [cantidad, id],
        type: sequelize.QueryTypes.UPDATE,
        transaction
    });
}

module.exports = {
    buscarProductos, buscarProducto, buscarPorIds, bloquearPorIds, descontarStock, reponerStock,
    crearProducto, actualizarProducto, eliminarProducto
};
