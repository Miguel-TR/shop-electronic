const datos = require('../data/productos');
const { precioFinal, leerFiltros, aplicarFiltros, contarMarcas } = require('../../src/services/catalogo');
const { ErrorPedido } = require('./pedidos');

function leerConsulta(query) {
    const { error, filtros } = leerFiltros(query);
    if (error) {
        return { error };
    }
    const { categoria = '', busqueda = '' } = query;
    if (typeof categoria !== 'string' || !/^\d*$/.test(categoria)) {
        return { error: 'La categoria no es valida' };
    }
    if (typeof busqueda !== 'string' || busqueda.length > 100) {
        return { error: 'La busqueda no es valida' };
    }
    return { consulta: { ...filtros, categoria: categoria ? Number(categoria) : null, busqueda: busqueda.trim() } };
}

const aProducto = (fila) => ({
    id: fila.id,
    titulo: fila.title,
    imagen: `/img/${fila.image}`,
    precio: Number(fila.price),
    descuento: Number(fila.discount) || 0,
    precioFinal: precioFinal(fila),
    disponible: fila.stock > 0
});

async function listarProductos(consulta) {
    const encontrados = await datos.buscarProductos(consulta);
    return {
        productos: aplicarFiltros(encontrados, consulta).map(aProducto),
        marcas: contarMarcas(encontrados.filter(p => p.brands?.id)).map(({ id, name, cantidad }) => ({ id, nombre: name, cantidad }))
    };
}

async function obtenerProducto(id) {
    const fila = await datos.buscarProducto(id);
    if (!fila) {
        throw new ErrorPedido(404, 'Producto no encontrado');
    }
    return {
        ...aProducto(fila),
        descripcion: fila.description,
        especificaciones: fila.specifications || '',
        garantia: fila.warranty || null,
        stock: fila.stock || 0,
        marca: fila.brand || null,
        categoria: fila.category?.id ? { id: fila.category.id, nombre: fila.category.name } : null
    };
}

module.exports = { leerConsulta, listarProductos, obtenerProducto };
