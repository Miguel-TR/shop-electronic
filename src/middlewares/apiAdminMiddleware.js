function apiAdminMiddleware(req, res, next) {
    const user = req.session.userLogin;
    if (!user) {
        return res.status(401).json({ error: 'Debes iniciar sesion' });
    }
    if (Number(user.rol) !== 1) {
        return res.status(403).json({ error: 'No tenes permisos de administrador' });
    }
    next();
}
module.exports = apiAdminMiddleware;
