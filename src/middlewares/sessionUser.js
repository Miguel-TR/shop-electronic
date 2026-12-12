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
        if (req.cookies.user && !req.session.userLogin) {
            const user = await db.User.findOne({ where: { email: req.cookies.user } });
            if (user) {
                req.session.userLogin = user;
            }
        }
    } catch (error) {
        console.error(error);
    }
    next();
}
module.exports = sessionUser;
