// Rotas /api/boleias
const express = require('express');
const { protect } = require('../middleware/auth');
const { listarBoleias, listarLocais, obterBoleia } = require('../controllers/boleiaController');
const { criarReserva, listarReservasDaBoleia } = require('../controllers/reservaController');
const {
  criarBoleia,
  minhasBoleias,
  editarBoleia,
  cancelarBoleia,
  concluirBoleia,
} = require('../controllers/ofertaController');
const { criarAvaliacao } = require('../controllers/avaliacaoController');
const { listarMensagens, enviarMensagem } = require('../controllers/mensagemController');

const router = express.Router();

router.use(protect); // todas as rotas precisam de utilizador autenticado

// Pesquisa e oferta
router.get('/', listarBoleias);
router.post('/', criarBoleia);
router.get('/minhas', minhasBoleias); // tem de vir antes de '/:id', senão "minhas" era tratado como id
router.get('/locais', listarLocais); // sugestões para a pesquisa (também antes de '/:id')

// Uma boleia
router.get('/:id', obterBoleia);
router.patch('/:id', editarBoleia);
router.patch('/:id/cancelar', cancelarBoleia);
router.patch('/:id/concluir', concluirBoleia);

// Reservas e avaliações de uma boleia
router.post('/:id/reservas', criarReserva);
router.get('/:id/reservas', listarReservasDaBoleia);
router.post('/:id/avaliacoes', criarAvaliacao);

// Chat da boleia (ecrã 05)
router.get('/:id/mensagens', listarMensagens);
router.post('/:id/mensagens', enviarMensagem);

module.exports = router;
