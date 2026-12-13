// Rotas /api/boleias
const express = require('express');
const { protect } = require('../middleware/fakeAuth'); // ⚠️ trocar por '../middleware/auth' quando existir
const { listarBoleias, obterBoleia } = require('../controllers/boleiaController');

const router = express.Router();

router.use(protect); // todas as rotas precisam de utilizador autenticado

router.get('/', listarBoleias);
router.get('/:id', obterBoleia);

module.exports = router;
