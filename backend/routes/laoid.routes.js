const express = require('express');
const router = express.Router();
const { laoidCallback } = require('../controllers/laoid.controller');

router.post('/laoid/auth/callback', laoidCallback);

module.exports = router;
