// Rotas /api/users (perfil)
const express = require('express');
const { protect } = require('../middleware/fakeAuth'); // ⚠️ trocar por '../middleware/auth' quando existir
const { meuPerfil, obterPerfil, editarPerfil, avaliacoesRecebidas } = require('../controllers/perfilController');

const router = express.Router();

router.use(protect);

router.get('/eu', meuPerfil); // antes de '/:id'
router.patch('/eu', editarPerfil);
router.get('/:id', obterPerfil);
router.get('/:id/avaliacoes', avaliacoesRecebidas);

module.exports = router;
