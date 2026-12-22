const express = require('express');
const { controller } = require('../controllers/productCartController');
const guestMiddleware = require('../middlewares/guestMiddleware');
const router = express.Router();

router.get('/carrito', guestMiddleware, controller.show);
router.post('/carrito/vaciar', guestMiddleware, controller.clear);
router.post('/carrito/:id', guestMiddleware, controller.add);
router.put('/carrito/:id', guestMiddleware, controller.update);
router.delete('/carrito/:id', guestMiddleware, controller.remove);

module.exports = router;
