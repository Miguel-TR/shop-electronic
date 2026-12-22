const ENTERO_MAXIMO = 2147483647;
const CANTIDAD_MAXIMA = 255;

class ErrorPedido extends Error {
    constructor(estado, mensaje) {
        super(mensaje);
        this.estado = estado;
    }
}

function validarEntero(valor, { minimo = 1, maximo = ENTERO_MAXIMO, mensaje }) {
    if (!Number.isInteger(valor) || valor < minimo || valor > maximo) {
        throw new ErrorPedido(400, mensaje);
    }
    return valor;
}

const leerId = (texto, mensaje = 'El producto no es valido') => validarEntero(/^\d+$/.test(texto) ? Number(texto) : NaN, { mensaje });

const leerCantidad = (valor) => validarEntero(valor, {
    maximo: CANTIDAD_MAXIMA, mensaje: `La cantidad debe ser un numero entero entre 1 y ${CANTIDAD_MAXIMA}`
});

function verificarStock({ title, stock }, cantidad) {
    if (cantidad > (stock || 0)) {
        throw new ErrorPedido(409, `Stock insuficiente para ${title}. Quedan ${stock || 0} unidades.`);
    }
    if (cantidad > CANTIDAD_MAXIMA) {
        throw new ErrorPedido(409, `Podes comprar hasta ${CANTIDAD_MAXIMA} unidades de ${title}`);
    }
}

module.exports = { ErrorPedido, validarEntero, leerId, leerCantidad, verificarStock };
