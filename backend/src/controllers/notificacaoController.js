// Controllers das notificações (o sino no topo de todas as páginas)
const mongoose = require('mongoose');
const Notificacao = require('../models/Notificacao');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/notificacoes - as 30 mais recentes e quantas estão por ler
const listarNotificacoes = asyncHandler(async (req, res) => {
  const [notificacoes, porLer] = await Promise.all([
    Notificacao.find({ destinatario: req.user._id }).sort({ createdAt: -1 }).limit(30).lean(),
    Notificacao.countDocuments({ destinatario: req.user._id, lida: false }),
  ]);
  res.json({ notificacoes, porLer });
});

// PATCH /api/notificacoes/lidas - marca todas como lidas
const marcarTodasLidas = asyncHandler(async (req, res) => {
  const { modifiedCount } = await Notificacao.updateMany({ destinatario: req.user._id, lida: false }, { lida: true });
  res.json({ marcadas: modifiedCount });
});

// PATCH /api/notificacoes/:id/lida - marca uma (só as minhas)
const marcarLida = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Id inválido' });
  const notificacao = await Notificacao.findOneAndUpdate(
    { _id: req.params.id, destinatario: req.user._id },
    { lida: true },
    { new: true }
  );
  if (!notificacao) return res.status(404).json({ error: 'Notificação não encontrada' });
  res.json(notificacao);
});

module.exports = { listarNotificacoes, marcarTodasLidas, marcarLida };
