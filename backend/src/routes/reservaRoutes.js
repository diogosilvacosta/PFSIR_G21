// Rotas /api/reservas
const express = require('express');
const { protect } = require('../middleware/fakeAuth'); // ⚠️ trocar por '../middleware/auth' quando existir
const {
  minhasReservas,
  aceitarReserva,
  rejeitarReserva,
  cancelarReserva,
} = require('../controllers/reservaController');

const router = express.Router();

router.use(protect);

router.get('/minhas', minhasReservas);
router.patch('/:id/aceitar', aceitarReserva);
router.patch('/:id/rejeitar', rejeitarReserva);
router.patch('/:id/cancelar', cancelarReserva);

module.exports = router;
