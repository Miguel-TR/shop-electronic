const { createHash } = require('crypto');
const db = require('../database/models');

const SEMANA = 7 * 24 * 60 * 60 * 1000;

// cambia junto con la clave, asi las cookies emitidas antes dejan de servir
const huella = (usuario) => createHash('sha256').update(usuario.password_user).digest('hex');

// un id de sesion nuevo en cada ingreso evita que alguien lo fije de antemano
function iniciarSesion(req, usuario) {
    return new Promise((resolver, rechazar) => {
        req.session.regenerate((error) => {
            if (error) {
                return rechazar(error);
            }
            req.session.userLogin = usuario;
            resolver();
        });
    });
}

function recordar(res, usuario) {
    const valor = [usuario.id, Date.now() + SEMANA, huella(usuario)].join('.');
    res.cookie('user', valor, { maxAge: SEMANA, httpOnly: true, sameSite: 'lax', signed: true });
}

async function buscarRecordado(cookie) {
    const [id, vence, marca] = String(cookie).split('.');
    if (!/^\d+$/.test(id) || !(Number(vence) > Date.now())) {
        return null;
    }
    const usuario = await db.User.findByPk(id);
    return usuario && huella(usuario) === marca ? usuario : null;
}

// las demas sesiones se cierran solas: sessionUser compara su clave con la de la base
function renovarClave(req, res, hash) {
    req.session.userLogin.password_user = hash;
    if (req.signedCookies.user) {
        recordar(res, req.session.userLogin);
    }
}

module.exports = { iniciarSesion, recordar, buscarRecordado, renovarClave };
