const db = require("../../database/models");

const controller = {

    renderList: async (req, res) => {
        try {
            const users = await db.User.findAll({ order: [['id', 'ASC']] });
            const formattedUsers = users.map(user => ({
                id: user.id,
                name: `${user.firstName} ${user.lastName}`,
                email: user.email,
                detail: `/users/${user.id}`
            }));

            res.json({
                "count": users.length,
                "users": formattedUsers
            });
        } catch (error) {
            console.error('Error al obtener los usuarios:', error);
            res.status(500).json({ error: 'Error al obtener los usuarios' });
        }
    },

    renderDetail: async (req, res) => {
        try {
            const user = await db.User.findByPk(req.params.id);
            if (!user) {
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }
            res.json({
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                phone: user.phone,
                email: user.email,
                avatarUrl: user.avatar ? `/img/user/${user.avatar}` : null
            });
        } catch (error) {
            console.error('Error al obtener el usuario:', error);
            res.status(500).json({ error: 'Error al obtener el usuario' });
        }
    }
};

module.exports = controller;
