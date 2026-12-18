// Rotas /api/auth (registo, login e utilizador atual)
const express = require('express');
const { protect } = require('../middleware/auth');
const { registo, login, eu } = require('../controllers/authController');

const router = express.Router();

router.post('/registo', registo);
router.post('/login', login);
router.get('/eu', protect, eu);

module.exports = router;
