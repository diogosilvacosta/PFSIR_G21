// Rotas /api/feedback (questionário de teste da app)
const express = require('express');
const { protect } = require('../middleware/auth');
const { enviarFeedback, resumoFeedback } = require('../controllers/feedbackController');

const router = express.Router();

router.use(protect);

router.post('/', enviarFeedback);
router.get('/resumo', resumoFeedback);

module.exports = router;
