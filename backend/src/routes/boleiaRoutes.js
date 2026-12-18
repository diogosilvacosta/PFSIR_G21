// Rotas /api/boleias
const express = require('express');
const { protect } = require('../middleware/fakeAuth'); // ⚠️ trocar por '../middleware/auth' quando existir
const { listarBoleias, obterBoleia } = require('../controllers/boleiaController');
const { criarReserva, listarReservasDaBoleia } = require('../controllers/reservaController');
const {
  criarBoleia,
  minhasBoleias,
  editarBoleia,
  cancelarBoleia,
  concluirBoleia,
} = require('../controllers/ofertaController');
const { criarAvaliacao } = require('../controllers/avaliacaoController');

const router = express.Router();

router.use(protect); // todas as rotas precisam de utilizador autenticado

// Pesquisa e oferta
router.get('/', listarBoleias);
router.post('/', criarBoleia);
router.get('/minhas', minhasBoleias); // tem de vir antes de '/:id', senão "minhas" era tratado como id

// Uma boleia
router.get('/:id', obterBoleia);
router.patch('/:id', editarBoleia);
router.patch('/:id/cancelar', cancelarBoleia);
router.patch('/:id/concluir', concluirBoleia);

// Reservas e avaliações de uma boleia
router.post('/:id/reservas', criarReserva);
router.get('/:id/reservas', listarReservasDaBoleia);
router.post('/:id/avaliacoes', criarAvaliacao);

module.exports = router;
