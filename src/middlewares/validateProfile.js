const { reglasPerfil } = require('./validateRegister');

const validacionesPerfil = reglasPerfil((req) => req.session.userLogin.id);

module.exports = { validacionesPerfil };
