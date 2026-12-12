const express = require('express');
const router = express.Router();
let productController = require('../controllers/productController');
const guestMiddleware = require('../middlewares/guestMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');
const { validations, validationErrors } = require('../middlewares/validationProductRegister');
const upload = require('../middlewares/productImage');

router.get('/', productController.index);
router.get('/search', productController.search);
router.get('/filter/:category', productController.filterByCategory);

router.get('/create', adminMiddleware, productController.create);
router.post('/create', adminMiddleware, upload.single('img'), validations, validationErrors, productController.store);

router.get('/detail/:id', guestMiddleware, productController.detail);

router.get('/edit/:id', adminMiddleware, productController.edit);
router.put('/edit/:id', adminMiddleware, upload.single('img'), validations, validationErrors, productController.update);

router.delete('/delete/:id', adminMiddleware, productController.destroy);

module.exports = router;
