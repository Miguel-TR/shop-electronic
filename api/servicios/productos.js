const fs = require('fs');
const path = require('path');
const datos = require('../data/productos');
const { enTransaccion } = require('../data/compras');
const { precioFinal, leerFiltros, aplicarFiltros, contarMarcas } = require('../../src/services/catalogo');
const { TITULO_REPETIDO } = require('../../src/middlewares/validationProductRegister');
const { opcionesProducto } = require('../../src/services/opciones');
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
        marcaId: fila.id_brand || null,
        categoria: fila.category?.id ? { id: fila.category.id, nombre: fila.category.name } : null
    };
}

async function obtenerOpciones() {
    const { marcas, categorias } = await opcionesProducto();
    const aOpcion = ({ id, name }) => ({ id, nombre: name });
    return { marcas: marcas.map(aOpcion), categorias: categorias.map(aOpcion) };
}

const aFila = (formulario, archivo) => ({
    title: formulario.title,
    description: formulario.description,
    price: Number(formulario.price),
    discount: Number(formulario.discount) || null,
    warranty: Number(formulario.warranty) || null,
    stock: Number(formulario.stock),
    specifications: formulario.specifications,
    id_brand: Number(formulario.brand),
    id_category: Number(formulario.category),
    image: archivo?.filename
});

// solo borra fotos subidas desde el panel, no las que trae el repositorio
function borrarFoto({ imagen }) {
    const nombre = path.basename(imagen);
    if (/^product-\d+\.\w+$/.test(nombre)) {
        fs.unlink(path.join(__dirname, '../../public/img', nombre), (error) => error && console.error(error));
    }
}

// si se vendio algo desde que se abrio el formulario, guardar el stock pisaria esa venta
function actualizar(id, fila, stockVisto) {
    return enTransaccion(async (transaccion) => {
        const [actual] = await datos.bloquearPorIds([id], transaccion);
        if (!actual) {
            throw new ErrorPedido(404, 'Producto no encontrado');
        }
        const stock = actual.stock || 0;
        const cambiaStock = fila.stock !== stockVisto;
        if (cambiaStock && stock !== stockVisto) {
            throw new ErrorPedido(409, `El stock cambio mientras editabas: ahora hay ${stock}. Volve a abrir la edicion.`);
        }
        await datos.actualizarProducto(id, { ...fila, stock: cambiaStock ? fila.stock : undefined }, transaccion);
    });
}

async function guardarProducto(id, formulario, archivo) {
    const anterior = id && await obtenerProducto(id);
    try {
        const fila = aFila(formulario, archivo);
        if (id) {
            await actualizar(id, fila, Number(formulario.stockVisto));
            if (archivo) {
                borrarFoto(anterior);
            }
        }
        return await obtenerProducto(id || await datos.crearProducto(fila));
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            throw new ErrorPedido(409, TITULO_REPETIDO);
        }
        throw error;
    }
}

async function eliminarProducto(id) {
    const producto = await obtenerProducto(id);
    try {
        await datos.eliminarProducto(id);
        borrarFoto(producto);
    } catch (error) {
        if (error.name === 'SequelizeForeignKeyConstraintError') {
            throw new ErrorPedido(409, 'El producto tiene ventas y no se puede eliminar. Dejalo con stock 0 para que no se venda.');
        }
        throw error;
    }
}

module.exports = { leerConsulta, listarProductos, obtenerProducto, obtenerOpciones, guardarProducto, eliminarProducto };
