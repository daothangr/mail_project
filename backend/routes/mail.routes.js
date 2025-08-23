// routes/mail.routes.js
const express = require('express');
const router = express.Router();
const authenticateToken = require('../middlewares/authenticateToken');
const upload = require('../middlewares/multer');
const { sendEmailHandler, getEmailsHandler, markEmailReadHandler } = require('../controllers/mail.controller');

router.post('/send-email', authenticateToken, upload.array('attachments'), sendEmailHandler);
router.get('/emails/:box', authenticateToken, getEmailsHandler);
router.post('/emails/:box/:uid', authenticateToken, markEmailReadHandler);

// dowload enpoint

module.exports = router;
