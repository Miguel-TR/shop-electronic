const { ErrorPedido } = require('../servicios/pedidos');

const responder = (mensaje, accion) => async (req, res) => {
    try {
        await accion(req, res);
    } catch (fallo) {
        if (fallo instanceof ErrorPedido) {
            return res.status(fallo.estado).json({ error: fallo.message });
        }
        console.error(fallo);
        res.status(500).json({ error: mensaje });
    }
};

module.exports = responder;
