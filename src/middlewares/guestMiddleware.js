function guestMiddleware(req, res, next) {
    if (req.session.userLogin) {
        return next();
    }
    if (req.method === 'GET') {
        req.session.returnTo = req.originalUrl;
    }
    res.redirect('/login');
}
module.exports = guestMiddleware;
