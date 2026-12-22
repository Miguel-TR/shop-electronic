const { compareSync, hashSync } = require('bcryptjs');
const datos = require('../data/usuarios');
const { EMAIL_REPETIDO } = require('../../src/middlewares/validateRegister');
const { ErrorPedido } = require('./pedidos');

const CLIENTE = 2;
const ROLES = { admin: '1', cliente: '2' };
// se compara siempre contra un hash para que el tiempo de respuesta no revele si el email existe
const HASH_SIN_USUARIO = hashSync('sin-usuario', 10);

const aPerfil = (usuario) => ({
    nombre: usuario.firstName,
    apellido: usuario.lastName,
    telefono: usuario.phone || '',
    email: usuario.email,
    imagen: `/img/user/${usuario.avatar || 'default-image.png'}`
});

async function verificarCredenciales({ email, password }) {
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
        throw new ErrorPedido(400, 'Ingresa tu email y tu contraseña');
    }
    const usuario = await datos.buscarPorEmail(email.trim());
    const coincide = compareSync(password, usuario?.password_user || HASH_SIN_USUARIO);
    if (!usuario || !coincide) {
        throw new ErrorPedido(401, 'El email o la contraseña no son correctos');
    }
    return usuario;
}

const aColumnas = ({ nombre, apellido, telefono, email }, archivo) => ({
    firstName: nombre,
    lastName: apellido,
    phone: telefono,
    email,
    ...(archivo && { avatar: archivo.filename })
});

async function guardar(accion) {
    try {
        return await accion();
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            throw new ErrorPedido(409, EMAIL_REPETIDO);
        }
        throw error;
    }
}

function registrar(formulario, archivo) {
    return guardar(() => datos.crear({
        avatar: 'default-image.png',
        ...aColumnas(formulario, archivo),
        password_user: hashSync(formulario.password, 10),
        rol: CLIENTE
    }));
}

async function actualizarPerfil(id, formulario, archivo) {
    await guardar(() => datos.actualizar(id, aColumnas(formulario, archivo)));
    return datos.buscarPorId(id);
}

async function cambiarClave(id, clave) {
    const hash = hashSync(clave, 10);
    await datos.actualizar(id, { password_user: hash });
    return hash;
}

const aUsuario = (usuario) => ({
    id: usuario.id,
    nombre: `${usuario.firstName} ${usuario.lastName}`,
    email: usuario.email,
    rol: Number(usuario.rol) === 1 ? 'admin' : 'cliente'
});

const listarUsuarios = async () => ({ usuarios: (await datos.listar()).map(aUsuario) });

async function cambiarRol(propioId, id, rol) {
    if (typeof rol !== 'string' || !Object.hasOwn(ROLES, rol)) {
        throw new ErrorPedido(400, 'El rol no es valido');
    }
    if (id === propioId) {
        throw new ErrorPedido(409, 'No podes cambiar tu propio rol');
    }
    if (!await datos.buscarPorId(id)) {
        throw new ErrorPedido(404, 'Usuario no encontrado');
    }
    await datos.actualizar(id, { rol: ROLES[rol] });
    return listarUsuarios();
}

module.exports = { listarUsuarios, cambiarRol, aPerfil, verificarCredenciales, registrar, actualizarPerfil, cambiarClave };
