const express = require('express');
const purchaseController = require('../controllers/purchaseController');
const guestMiddleware = require('../middlewares/guestMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');
const router = express.Router();

router.get('/', guestMiddleware, adminMiddleware, purchaseController.list);
router.get('/:id', guestMiddleware, purchaseController.detail);
router.post('/', guestMiddleware, purchaseController.create);

module.exports = router;
