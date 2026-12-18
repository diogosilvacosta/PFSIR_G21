// Rotas /api/avaliacoes
const express = require('express');
const { protect } = require('../middleware/auth');
const { avaliacoesPendentes } = require('../controllers/avaliacaoController');

const router = express.Router();

router.use(protect);

router.get('/pendentes', avaliacoesPendentes);

module.exports = router;
