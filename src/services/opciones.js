const db = require('../database/models');

async function opcionesProducto() {
    const [marcas, categorias] = await Promise.all([
        db.Brand.findAll({ order: [['name', 'ASC']] }),
        db.Category.findAll({ order: [['id', 'ASC']] })
    ]);
    return { marcas, categorias };
}

module.exports = { opcionesProducto };
