const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/askController');

router.post('/', ctrl.ask);

module.exports = router;
