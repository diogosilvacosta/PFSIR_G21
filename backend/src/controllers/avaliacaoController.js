// Controllers das avaliações (ecrã 06): depois de uma boleia concluída,
// o condutor avalia os passageiros e cada passageiro avalia o condutor.
const mongoose = require('mongoose');
const Boleia = require('../models/Boleia');
const Reserva = require('../models/Reserva');
const Avaliacao = require('../models/Avaliacao');
require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const recalcularMedia = require('../utils/recalcularMedia');

// Quem fez a viagem: o condutor e os passageiros com reserva aceite
const participantesDe = async (boleia) => {
  const aceites = await Reserva.find({ boleia: boleia._id, estado: 'aceite' }).select('passageiro');
  return {
    condutor: boleia.condutor,
    passageiros: aceites.map((r) => r.passageiro),
  };
};

const papelNaBoleia = ({ condutor, passageiros }, userId) => {
  if (condutor.equals(userId)) return 'condutor';
  if (passageiros.some((p) => p.equals(userId))) return 'passageiro';
  return null;
};

// POST /api/boleias/:id/avaliacoes   body: { avaliado, estrelas: 1-5, comentario }
const criarAvaliacao = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { avaliado, comentario } = req.body;
  const estrelas = Number(req.body.estrelas);

  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(avaliado)) {
    return res.status(400).json({ error: 'Id inválido' });
  }
  if (!Number.isInteger(estrelas) || estrelas < 1 || estrelas > 5) {
    return res.status(400).json({ error: 'As estrelas têm de ser um número inteiro de 1 a 5' });
  }

  const boleia = await Boleia.findById(id);
  if (!boleia) return res.status(404).json({ error: 'Boleia não encontrada' });
  if (boleia.estado !== 'concluida') {
    return res.status(400).json({ error: 'Só podes avaliar depois de a boleia estar concluída' });
  }

  const participantes = await participantesDe(boleia);
  const papelAutor = papelNaBoleia(participantes, req.user._id);
  const papelAvaliado = papelNaBoleia(participantes, avaliado);

  if (!papelAutor) return res.status(403).json({ error: 'Só quem fez a viagem pode avaliar' });
  if (!papelAvaliado) return res.status(400).json({ error: 'Essa pessoa não fez esta viagem' });
  if (req.user._id.equals(avaliado)) return res.status(400).json({ error: 'Não te podes avaliar a ti próprio' });
  // Passageiros avaliam o condutor, o condutor avalia os passageiros (passageiros não se avaliam entre si)
  if (papelAutor === 'passageiro' && papelAvaliado === 'passageiro') {
    return res.status(400).json({ error: 'Os passageiros só avaliam o condutor' });
  }

  // Se já tiver avaliado, o índice único dá erro 11000 (tratado no app.js → 409)
  const avaliacao = await Avaliacao.create({
    boleia: boleia._id,
    autor: req.user._id,
    avaliado,
    papel: papelAvaliado,
    estrelas,
    comentario,
  });
  const media = await recalcularMedia(avaliado);

  res.status(201).json({ avaliacao, ...media });
});

// GET /api/avaliacoes/pendentes
// Pessoas que o utilizador ainda pode avaliar (boleias concluídas em que participou)
const avaliacoesPendentes = asyncHandler(async (req, res) => {
  const eu = req.user._id;

  // Boleias concluídas onde fui condutor ou passageiro aceite
  const comoPassageiro = await Reserva.find({ passageiro: eu, estado: 'aceite' }).distinct('boleia');
  const boleias = await Boleia.find({
    estado: 'concluida',
    $or: [{ condutor: eu }, { _id: { $in: comoPassageiro } }],
  })
    .sort({ dataHora: -1 })
    .limit(20)
    .populate('condutor', 'nome');

  const jaAvaliados = await Avaliacao.find({ autor: eu, boleia: { $in: boleias.map((b) => b._id) } })
    .select('boleia avaliado')
    .lean();
  const feito = new Set(jaAvaliados.map((a) => `${a.boleia}:${a.avaliado}`));

  const pendentes = [];
  for (const boleia of boleias) {
    // Condutor com a conta apagada: não há ninguém para avaliar nem para nos avaliar
    if (!boleia.condutor) continue;
    const resumo = { _id: boleia._id, origem: boleia.origem.local, destino: boleia.destino.local, dataHora: boleia.dataHora };

    if (boleia.condutor._id.equals(eu)) {
      // Sou o condutor: posso avaliar cada passageiro
      const aceites = await Reserva.find({ boleia: boleia._id, estado: 'aceite' }).populate('passageiro', 'nome');
      for (const r of aceites) {
        if (!r.passageiro || feito.has(`${boleia._id}:${r.passageiro._id}`)) continue;
        pendentes.push({ boleia: resumo, avaliado: { _id: r.passageiro._id, nome: r.passageiro.nome }, papel: 'passageiro' });
      }
    } else if (!feito.has(`${boleia._id}:${boleia.condutor._id}`)) {
      // Sou passageiro: posso avaliar o condutor
      pendentes.push({ boleia: resumo, avaliado: { _id: boleia.condutor._id, nome: boleia.condutor.nome }, papel: 'condutor' });
    }
  }

  res.json(pendentes);
});

module.exports = { criarAvaliacao, avaliacoesPendentes };
