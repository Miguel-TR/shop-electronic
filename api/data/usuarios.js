const db = require('../../src/database/models');

const buscarPorEmail = (email) => db.User.findOne({ where: { email } });
const buscarPorId = (id) => db.User.findByPk(id);
const listar = () => db.User.findAll({ attributes: ['id', 'firstName', 'lastName', 'email', 'rol'], order: [['id', 'ASC']] });
const crear = (usuario) => db.User.create(usuario);
const actualizar = (id, cambios) => db.User.update(cambios, { where: { id } });

module.exports = { buscarPorEmail, buscarPorId, listar, crear, actualizar };
