const express = require('express');
const { renderAbout } = require('../controllers/aboutControler');

const creditos = require('../services/creditos');

const router = express.Router();

router.get('/about', renderAbout);

router.get('/creditos', (req, res) => res.render('creditos', { title: 'Créditos de las fotos', creditos }));

module.exports = router;