const db = require('../database/models');

async function sessionUser(req, res, next) {
    try {
        if (req.session.userLogin && req.session.userLogin.id) {
            const user = await db.User.findByPk(req.session.userLogin.id);
            if (user) {
                req.session.userLogin = user;
            } else {
                delete req.session.userLogin;
            }
        }
        if (req.signedCookies.user && !req.session.userLogin) {
            const user = await db.User.findOne({ where: { email: req.signedCookies.user } });
            if (user) {
                req.session.userLogin = user;
            }
        }
    } catch (error) {
        console.error(error);
    }
    res.locals.user = req.session.userLogin || null;
    res.locals.cantidadCarrito = Object.values(req.session.cart || {}).reduce((total, n) => total + n, 0);
    next();
}
module.exports = sessionUser;
