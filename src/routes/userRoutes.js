const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const guestMiddleware = require('../middlewares/guestMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');
const { inputsValues, validationErrors } = require('../middlewares/validateRegister');
const upload =  require('../middlewares/userAvatar');
const { validacionesPerfil, erroresPerfil } = require('../middlewares/validateProfile');
const { validacionesClave, erroresClave } = require('../middlewares/validatePassword');
const { inputsValuesLogin, validationErrorsLogin } = require('../middlewares/validateLogin');
const limitarIngresos = require('../middlewares/limitarIngresos');

const limite = limitarIngresos((req, res, mensaje) => res.render('login', {
    title: 'Iniciar Sesion', old: { email: req.body.email }, errors: { email: { msg: mensaje } }
}));

router.get('/search', userController.search);
router.get('/login', userController.renderLogin);
router.get('/register/', userController.createUser);
router.post('/register', upload.single('img'), inputsValues, validationErrors, userController.storeUser);
router.post('/login', limite, inputsValuesLogin, validationErrorsLogin, userController.loginProcess);
router.post('/user/:email', userController.logOut);
router.get('/user/:email', guestMiddleware, userController.renderProfile);
router.get('/userDetail/', guestMiddleware, userController.renderDetail);
router.get('/editUser/', guestMiddleware, userController.renderEdit);
router.put('/editUser/', guestMiddleware, upload.single('img'), validacionesPerfil, erroresPerfil, userController.renderUpdate);
router.get('/editUserPass/', guestMiddleware, userController.renderEditPass);
router.put('/editUserPass/', guestMiddleware, validacionesClave, erroresClave, userController.renderUpdatePass);
router.get('/userList/', adminMiddleware, userController.renderList);
router.put('/userListUp/:id', adminMiddleware, userController.renderListUpdateUp);
router.put('/userListDown/:id', adminMiddleware, userController.renderListUpdateDown);

module.exports = router;
