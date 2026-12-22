function apiAuthMiddleware(req, res, next) {
    if (!req.session.userLogin) {
        return res.status(401).json({ error: 'Debes iniciar sesion' });
    }
    res.set('Cache-Control', 'no-store');
    next();
}
module.exports = apiAuthMiddleware;
