// Rotas /api/notificacoes
const express = require('express');
const { protect } = require('../middleware/auth');
const { listarNotificacoes, marcarTodasLidas, marcarLida } = require('../controllers/notificacaoController');

const router = express.Router();

router.use(protect);

router.get('/', listarNotificacoes);
router.patch('/lidas', marcarTodasLidas); // antes de '/:id/lida'
router.patch('/:id/lida', marcarLida);

module.exports = router;
