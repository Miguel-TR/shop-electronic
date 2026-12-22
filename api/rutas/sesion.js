const express = require('express');

const router = express.Router();

router.get('/', (req, res) => {
    const { user, cantidadCarrito } = res.locals;
    res.set('Cache-Control', 'no-store').json({
        usuario: user && { nombre: user.firstName, esAdmin: Number(user.rol) === 1 },
        cantidadCarrito
    });
});

module.exports = router;
