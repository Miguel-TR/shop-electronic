const datos = require('../data/productos');
const { precioFinal } = require('../../src/services/catalogo');
const { ErrorPedido, verificarStock } = require('./pedidos');

async function obtenerCarrito(sesion) {
    const guardado = sesion.cart || {};
    const filas = await datos.buscarPorIds(Object.keys(guardado).map(Number));
    if (filas.length !== Object.keys(guardado).length) {
        sesion.cart = Object.fromEntries(filas.map(({ id }) => [id, guardado[id]]));
    }
    const productos = filas.map((fila) => ({
        id: fila.id,
        titulo: fila.title,
        imagen: `/img/${fila.image}`,
        precioFinal: precioFinal(fila),
        stock: fila.stock || 0,
        cantidad: guardado[fila.id],
        subtotal: precioFinal(fila) * guardado[fila.id]
    }));
    return {
        productos,
        cantidad: productos.reduce((suma, p) => suma + p.cantidad, 0),
        total: productos.reduce((suma, p) => suma + p.subtotal, 0)
    };
}

async function guardarCantidad(sesion, id, calcular) {
    const [producto] = await datos.buscarPorIds([id]);
    if (!producto) {
        throw new ErrorPedido(404, 'Producto no encontrado');
    }
    const cantidad = calcular(sesion.cart?.[id] || 0);
    verificarStock(producto, cantidad);
    sesion.cart = { ...sesion.cart, [id]: cantidad };
    return obtenerCarrito(sesion);
}

const agregarProducto = (sesion, id, cantidad) => guardarCantidad(sesion, id, (actual) => actual + cantidad);

async function cambiarCantidad(sesion, id, cantidad) {
    if (!sesion.cart?.[id]) {
        throw new ErrorPedido(404, 'El producto no esta en el carrito');
    }
    return guardarCantidad(sesion, id, () => cantidad);
}

function quitarProducto(sesion, id) {
    const restantes = { ...sesion.cart };
    delete restantes[id];
    sesion.cart = restantes;
    return obtenerCarrito(sesion);
}

function vaciarCarrito(sesion) {
    sesion.cart = {};
    return obtenerCarrito(sesion);
}

module.exports = { obtenerCarrito, agregarProducto, cambiarCantidad, quitarProducto, vaciarCarrito };
