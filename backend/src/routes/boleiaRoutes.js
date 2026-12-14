// Rotas /api/boleias
const express = require('express');
const { protect } = require('../middleware/fakeAuth'); // ⚠️ trocar por '../middleware/auth' quando existir
const { listarBoleias, obterBoleia } = require('../controllers/boleiaController');
const { criarReserva, listarReservasDaBoleia } = require('../controllers/reservaController');

const router = express.Router();

router.use(protect); // todas as rotas precisam de utilizador autenticado

router.get('/', listarBoleias);
router.get('/:id', obterBoleia);
router.post('/:id/reservas', criarReserva);
router.get('/:id/reservas', listarReservasDaBoleia);

module.exports = router;
