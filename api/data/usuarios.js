const db = require('../../src/database/models');

const buscarPorEmail = (email) => db.User.findOne({ where: { email } });
const buscarPorId = (id) => db.User.findByPk(id);
const crear = (usuario) => db.User.create(usuario);
const actualizar = (id, cambios) => db.User.update(cambios, { where: { id } });

module.exports = { buscarPorEmail, buscarPorId, crear, actualizar };
