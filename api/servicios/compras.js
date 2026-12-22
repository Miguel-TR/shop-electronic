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

// entregado y cancelado son finales
const SIGUIENTES = {
    pendiente: ['preparado', 'cancelado'],
    preparado: ['entregado', 'cancelado'],
    entregado: [],
    cancelado: []
};

const esAdmin = (usuario) => Number(usuario.rol) === 1;
const duenio = (usuario) => (esAdmin(usuario) ? null : usuario.id);

function leerEstado(estado) {
    if (typeof estado !== 'string' || !Object.hasOwn(SIGUIENTES, estado)) {
        throw new ErrorPedido(400, 'El estado no es valido');
    }
    return estado;
}

const aCompra = (fila, usuario) => ({
    id: fila.id,
    fecha: fila.created_at,
    total: Number(fila.total),
    estado: fila.estado,
    cantidad: Number(fila.cantidad),
    ...(esAdmin(usuario) && { cliente: { nombre: `${fila.firstname} ${fila.lastname}`, email: fila.email, telefono: fila.phone || '' } })
});

async function listarCompras(usuario, estado) {
    const filas = await datosCompras.buscarCompras({ usuarioId: duenio(usuario), estado: estado ? leerEstado(estado) : null });
    return { compras: filas.map((fila) => aCompra(fila, usuario)) };
}

async function obtenerCompra(usuario, id) {
    const fila = await datosCompras.buscarCompra(id, duenio(usuario));
    if (!fila) {
        throw new ErrorPedido(404, 'Compra no encontrada');
    }
    const items = await datosCompras.buscarItems(id);
    return {
        ...aCompra(fila, usuario),
        siguientes: esAdmin(usuario) ? SIGUIENTES[fila.estado] : [],
        productos: items.map(({ id: productoId, title, image, amount, subtotal }) => ({
            id: productoId, titulo: title, imagen: `/img/${image}`, cantidad: amount, subtotal: Number(subtotal)
        }))
    };
}

async function cambiarEstado(usuario, id, estado) {
    leerEstado(estado);
    await datosCompras.enTransaccion(async (transaccion) => {
        const compra = await datosCompras.bloquearCompra(id, transaccion);
        if (!compra) {
            throw new ErrorPedido(404, 'Compra no encontrada');
        }
        if (!SIGUIENTES[compra.estado].includes(estado)) {
            throw new ErrorPedido(409, `Un pedido ${compra.estado} no puede pasar a ${estado}`);
        }
        await datosCompras.guardarEstado(id, estado, transaccion);
        if (estado === 'cancelado') {
            for (const item of await datosCompras.buscarItems(id, transaccion)) {
                await datosProductos.reponerStock(item.id, item.amount, transaccion);
            }
        }
    });
    return obtenerCompra(usuario, id);
}

module.exports = { comprar, listarCompras, obtenerCompra, cambiarEstado };
