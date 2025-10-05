const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/jobsController');

router.post('/', ctrl.createJob);
router.get('/:id', ctrl.getJob);
router.post('/:id/match', ctrl.matchJob);

module.exports = router;
