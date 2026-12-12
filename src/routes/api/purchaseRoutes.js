const express = require('express');
const router = express.Router();
const purchaseAPI = require('../../controllers/api/purchaseApi');

router.get('/', purchaseAPI.list);
router.get('/:id', purchaseAPI.detail);

module.exports = router;
