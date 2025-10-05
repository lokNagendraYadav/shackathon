const express = require('express');
const multer = require('multer');
const upload = multer({ dest: './server/uploads' });
const controller = require('../controllers/resumeController');

const router = express.Router();

// single or multiple files
router.post('/', upload.any(), controller.uploadResumes);

// list with pagination and optional q search on metadata
router.get('/', controller.listResumes);
router.get('/:id', controller.getResumeById);

module.exports = router;
