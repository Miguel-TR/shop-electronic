const VENTANA = 15 * 60 * 1000;
const MAXIMO_POR_CUENTA = 5;
const MAXIMO_POR_IP = 30;
const intentos = new Map();

const claves = (ip, email) => [
    [`${ip}|${String(email).trim().toLowerCase().slice(0, 100)}`, MAXIMO_POR_CUENTA],
    [ip, MAXIMO_POR_IP]
];

// cuenta el intento antes de verificar la clave, para que varios pedidos a la vez no evadan el limite
function registrarIntento(ip, email) {
    const ahora = Date.now();
    intentos.forEach(({ vence }, clave) => vence <= ahora && intentos.delete(clave));
    const bloqueo = claves(ip, email).map(([clave, maximo]) => {
        const intento = intentos.get(clave);
        return intento?.cantidad >= maximo ? intento.vence - ahora : 0;
    });
    const espera = Math.max(...bloqueo);
    if (!espera) {
        claves(ip, email).forEach(([clave]) => {
            const { cantidad, vence } = intentos.get(clave) || { cantidad: 0, vence: ahora + VENTANA };
            intentos.set(clave, { cantidad: cantidad + 1, vence });
        });
    }
    return Math.ceil(espera / 1000);
}

function olvidarIntentos(ip, email) {
    const [[cuenta]] = claves(ip, email);
    intentos.delete(cuenta);
    const porIp = intentos.get(ip);
    if (porIp) {
        porIp.cantidad = Math.max(0, porIp.cantidad - 1);
    }
}

module.exports = { registrarIntento, olvidarIntentos };
