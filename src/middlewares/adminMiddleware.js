function adminMiddleware(req, res, next) {
    const user = req.session.userLogin;
    if (user && Number(user.rol) === 1) {
        return next();
    }
    if (!user) {
        if (req.method === 'GET') {
            req.session.returnTo = req.originalUrl;
        }
        return res.redirect('/login');
    }
    res.status(403).send('No tenes permisos de administrador');
}
module.exports = adminMiddleware;
