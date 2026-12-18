// Rotas /api/mobilidade (ecrã 07 - mapa de mobilidade)
const express = require('express');
const { protect } = require('../middleware/auth');
const { mapaMobilidade } = require('../controllers/mobilidadeController');

const router = express.Router();

router.get('/', protect, mapaMobilidade);

module.exports = router;
