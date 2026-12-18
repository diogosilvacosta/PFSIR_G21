// Rotas /api/conversas (lista de chats do utilizador)
const express = require('express');
const { protect } = require('../middleware/auth');
const { minhasConversas } = require('../controllers/mensagemController');

const router = express.Router();

router.get('/', protect, minhasConversas);

module.exports = router;
