const datosCompras = require('../data/compras');
const datosProductos = require('../data/productos');
const { precioFinal } = require('../../src/services/catalogo');
const { obtenerCarrito } = require('./carrito');
const { ErrorPedido, verificarStock } = require('./pedidos');

async function comprar(sesion, totalVisto) {
    const { productos } = await obtenerCarrito(sesion);
    if (!productos.length) {
        throw new ErrorPedido(409, 'El carrito esta vacio');
    }
    const compra = await datosCompras.enTransaccion(async (transaccion) => {
        const filas = await datosProductos.bloquearPorIds(productos.map(({ id }) => id), transaccion);
        if (filas.length !== productos.length) {
            throw new ErrorPedido(409, 'Un producto del carrito ya no esta disponible');
        }
        const items = filas.map((fila, i) => {
            const { cantidad } = productos[i];
            verificarStock(fila, cantidad);
            return { productoId: fila.id, cantidad, subtotal: precioFinal(fila) * cantidad };
        });
        const total = items.reduce((suma, { subtotal }) => suma + subtotal, 0);
        if (totalVisto !== undefined && total !== totalVisto) {
            throw new ErrorPedido(409, 'El total del carrito cambio. Revisalo antes de comprar.');
        }
        const id = await datosCompras.crearCompra(sesion.userLogin.id, total, transaccion);
        for (const item of items) {
            await datosCompras.agregarItem({ compraId: id, ...item }, transaccion);
            await datosProductos.descontarStock(item.productoId, item.cantidad, transaccion);
        }
        return { id, total };
    });
    sesion.cart = {};
    return compra;
}

module.exports = { comprar };
