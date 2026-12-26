// Controllers das reservas (ecrã 03 - botão "Reservar lugar" e gestão pelo condutor)
const mongoose = require('mongoose');
const Boleia = require('../models/Boleia');
const Reserva = require('../models/Reserva');
require('../models/User'); // regista o modelo User para o populate('condutor') funcionar
const asyncHandler = require('../utils/asyncHandler');
const { notificar, descreverBoleia } = require('../utils/notificar');
const { viagensSobrepostas } = require('../utils/horarios');

// POST /api/boleias/:id/reservas   body: { lugares: 1, confirmar?: true }
// O passageiro pede lugar. Fica "pendente" até o condutor aceitar.
// Se já tiver outro pedido para um horário sobreposto, recebe um aviso (409) e só avança
// se confirmar. Se nessa hora for ele o condutor de outra boleia, não pode pedir lugar.
const criarReserva = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const lugares = Number(req.body.lugares ?? 1);
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'Id inválido' });
  if (!Number.isInteger(lugares) || lugares < 1) {
    return res.status(400).json({ error: 'Número de lugares inválido' });
  }

  const boleia = await Boleia.findById(id);
  if (!boleia) return res.status(404).json({ error: 'Boleia não encontrada' });
  if (boleia.estado !== 'ativa' || boleia.dataHora < new Date()) {
    return res.status(400).json({ error: 'Esta boleia já não aceita reservas' });
  }
  if (boleia.condutor.equals(req.user._id)) {
    return res.status(400).json({ error: 'Não podes reservar a tua própria boleia' });
  }
  if (boleia.lugaresLivres < lugares) {
    return res.status(409).json({ error: 'Não há lugares livres suficientes' });
  }

  const sobrepostas = await viagensSobrepostas(req.user._id, boleia);
  const comoCondutor = sobrepostas.find((s) => s.papel === 'condutor');
  if (comoCondutor) {
    return res.status(409).json({
      error: `À mesma hora és tu o condutor da boleia ${descreverBoleia(comoCondutor.boleia)}.`,
      codigo: 'CONDUTOR_A_MESMA_HORA',
    });
  }
  if (sobrepostas.length && req.body.confirmar !== true) {
    const lista = sobrepostas.map((s) => descreverBoleia(s.boleia)).join('; ');
    return res.status(409).json({
      error: `Já tens um pedido para um horário sobreposto: ${lista}.`,
      codigo: 'PEDIDO_SOBREPOSTO',
      sobrepostas: sobrepostas.map((s) => ({
        boleia: s.boleia._id,
        reserva: s.reserva._id,
        estado: s.reserva.estado,
        descricao: descreverBoleia(s.boleia),
      })),
    });
  }

  // Se já tiver uma reserva ativa, o índice único dá erro 11000 (tratado no app.js → 409)
  const reserva = await Reserva.create({ boleia: id, passageiro: req.user._id, lugares });

  await notificar(boleia.condutor, {
    tipo: 'pedido',
    texto: `${req.user.nome} pediu ${lugares > 1 ? `${lugares} lugares` : 'lugar'} na tua boleia ${descreverBoleia(boleia)}`,
    link: `boleia.html?id=${boleia._id}`,
    boleia: boleia._id,
  });

  res.status(201).json(reserva);
});

// GET /api/boleias/:id/reservas  (só o condutor) - pedidos para aprovar
const listarReservasDaBoleia = asyncHandler(async (req, res) => {
  const boleia = await Boleia.findById(req.params.id);
  if (!boleia) return res.status(404).json({ error: 'Boleia não encontrada' });
  if (!boleia.condutor.equals(req.user._id)) {
    return res.status(403).json({ error: 'Só o condutor pode ver os pedidos' });
  }
  const reservas = await Reserva.find({ boleia: boleia._id })
    .sort({ createdAt: 1 })
    .populate('passageiro', 'nome curso avaliacaoMedia');
  res.json(reservas);
});

// GET /api/reservas/minhas - as reservas do utilizador atual (como passageiro)
const minhasReservas = asyncHandler(async (req, res) => {
  const reservas = await Reserva.find({ passageiro: req.user._id })
    .sort({ createdAt: -1 })
    .populate({ path: 'boleia', populate: { path: 'condutor', select: 'nome' } });
  res.json(reservas);
});

// Ajuda: carrega a reserva + boleia e confirma que o utilizador é o condutor
const carregarComoCondutor = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ error: 'Id inválido' });
    return null;
  }
  const reserva = await Reserva.findById(req.params.id).populate('boleia');
  // reserva.boleia fica null se a boleia tiver sido apagada (populate sem resultado)
  if (!reserva || !reserva.boleia) {
    res.status(404).json({ error: 'Reserva não encontrada' });
    return null;
  }
  if (!reserva.boleia.condutor.equals(req.user._id)) {
    res.status(403).json({ error: 'Só o condutor pode aceitar ou rejeitar' });
    return null;
  }
  if (reserva.estado !== 'pendente') {
    res.status(400).json({ error: `A reserva já está ${reserva.estado}` });
    return null;
  }
  return reserva;
};

// PATCH /api/reservas/:id/aceitar
// Controlo de lugares: só desconta se ainda houver lugares, numa única operação
// atómica no MongoDB. Assim, dois "aceitar" ao mesmo tempo nunca deixam a
// boleia com lugares negativos.
const aceitarReserva = asyncHandler(async (req, res) => {
  const reserva = await carregarComoCondutor(req, res);
  if (!reserva) return;

  // Não faz sentido aceitar passageiros numa boleia cancelada, concluída ou que já partiu
  if (reserva.boleia.estado !== 'ativa' || reserva.boleia.dataHora < new Date()) {
    return res.status(400).json({ error: 'Esta boleia já não aceita passageiros' });
  }

  const boleia = await Boleia.findOneAndUpdate(
    { _id: reserva.boleia._id, estado: 'ativa', lugaresLivres: { $gte: reserva.lugares } },
    { $inc: { lugaresLivres: -reserva.lugares } },
    { new: true }
  );
  if (!boleia) return res.status(409).json({ error: 'Já não há lugares livres suficientes' });

  // Só muda para "aceite" se ainda estiver pendente (o passageiro pode ter cancelado entretanto)
  const atualizada = await Reserva.findOneAndUpdate(
    { _id: reserva._id, estado: 'pendente' },
    { estado: 'aceite' },
    { new: true }
  );
  if (!atualizada) {
    // Devolve os lugares que tínhamos descontado
    await Boleia.updateOne({ _id: boleia._id }, { $inc: { lugaresLivres: reserva.lugares } });
    return res.status(409).json({ error: 'A reserva mudou de estado entretanto' });
  }

  await notificar(atualizada.passageiro, {
    tipo: 'aceite',
    texto: `${req.user.nome} aceitou o teu pedido para ${descreverBoleia(boleia)}. Boa viagem!`,
    link: `boleia.html?id=${boleia._id}`,
    boleia: boleia._id,
  });

  // Se o passageiro ainda tiver pedidos pendentes à mesma hora, sugere cancelá-los,
  // para não ficar um lugar ocupado noutra boleia por alguém que não vai aparecer.
  const pendentes = (await viagensSobrepostas(atualizada.passageiro, boleia)).filter(
    (s) => s.papel === 'passageiro' && s.reserva.estado === 'pendente'
  );
  if (pendentes.length) {
    await notificar(atualizada.passageiro, {
      tipo: 'sobreposta',
      texto: `Ainda tens ${pendentes.length === 1 ? 'um pedido pendente' : `${pendentes.length} pedidos pendentes`} à mesma hora (${pendentes
        .map((s) => descreverBoleia(s.boleia))
        .join('; ')}). Cancela-${pendentes.length === 1 ? 'o' : 'os'} para libertar o lugar.`,
      link: 'reservas.html',
      boleia: boleia._id,
    });
  }

  res.json({ reserva: atualizada, lugaresLivres: boleia.lugaresLivres });
});

// PATCH /api/reservas/:id/rejeitar
const rejeitarReserva = asyncHandler(async (req, res) => {
  const reserva = await carregarComoCondutor(req, res);
  if (!reserva) return;
  reserva.estado = 'rejeitada';
  await reserva.save();
  await notificar(reserva.passageiro, {
    tipo: 'rejeitada',
    texto: `O teu pedido para ${descreverBoleia(reserva.boleia)} não foi aceite. Procura outra boleia.`,
    link: 'index.html',
    boleia: reserva.boleia._id,
  });
  res.json({ ...reserva.toObject(), boleia: reserva.boleia._id });
});

// PATCH /api/reservas/:id/cancelar  (o passageiro desiste)
// Se a reserva já estava aceite, os lugares voltam a ficar livres.
const cancelarReserva = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Id inválido' });
  const reserva = await Reserva.findById(req.params.id);
  if (!reserva) return res.status(404).json({ error: 'Reserva não encontrada' });
  if (!reserva.passageiro.equals(req.user._id)) {
    return res.status(403).json({ error: 'Só podes cancelar as tuas reservas' });
  }

  const estadoAnterior = reserva.estado;
  const atualizada = await Reserva.findOneAndUpdate(
    { _id: reserva._id, estado: { $in: ['pendente', 'aceite'] } },
    { estado: 'cancelada' },
    { new: true }
  );
  if (!atualizada) return res.status(400).json({ error: `A reserva já está ${reserva.estado}` });

  if (estadoAnterior === 'aceite') {
    await Boleia.updateOne({ _id: reserva.boleia }, { $inc: { lugaresLivres: reserva.lugares } });
  }

  const boleia = await Boleia.findById(reserva.boleia);
  if (boleia) {
    await notificar(boleia.condutor, {
      tipo: 'cancelada',
      texto: `${req.user.nome} cancelou a reserva na tua boleia ${descreverBoleia(boleia)}`,
      link: `boleia.html?id=${boleia._id}`,
      boleia: boleia._id,
    });
  }
  res.json(atualizada);
});

module.exports = {
  criarReserva,
  listarReservasDaBoleia,
  minhasReservas,
  aceitarReserva,
  rejeitarReserva,
  cancelarReserva,
};
