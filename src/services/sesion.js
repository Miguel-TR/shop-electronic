const SEMANA = 7 * 24 * 60 * 60 * 1000;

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
    res.cookie('user', usuario.email, { maxAge: SEMANA, httpOnly: true, sameSite: 'lax', signed: true });
}

module.exports = { iniciarSesion, recordar };
