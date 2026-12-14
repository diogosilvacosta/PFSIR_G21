// Controllers do condutor (ecrã 04 - oferecer boleia e gerir as boleias que ofereceu)
const mongoose = require('mongoose');
const Boleia = require('../models/Boleia');
const Reserva = require('../models/Reserva');
const asyncHandler = require('../utils/asyncHandler');

// Campos que o condutor pode preencher. Tudo o resto (condutor, lugaresLivres, estado)
// é decidido pelo servidor, para ninguém criar boleias em nome de outro ou com lugares a mais.
const CAMPOS_EDITAVEIS = ['origem', 'destino', 'paragens', 'dataHora', 'lugaresTotal', 'preco', 'viatura', 'preferencias'];

const escolherCampos = (body) => {
  const dados = {};
  for (const campo of CAMPOS_EDITAVEIS) {
    if (body[campo] !== undefined) dados[campo] = body[campo];
  }
  return dados;
};

// Regras que o schema sozinho não garante
const validarOferta = (dados, { parcial = false } = {}) => {
  if (!parcial || dados.dataHora !== undefined) {
    const data = new Date(dados.dataHora);
    if (Number.isNaN(data.getTime())) return 'Data/hora de partida inválida';
    if (data <= new Date()) return 'A data/hora de partida tem de ser no futuro';
  }
  if (dados.origem?.local && dados.destino?.local &&
      dados.origem.local.trim().toLowerCase() === dados.destino.local.trim().toLowerCase()) {
    return 'A origem e o destino não podem ser iguais';
  }
  if (dados.preco !== undefined && Number(dados.preco) > 50) return 'O preço por pessoa não pode passar de 50 €';
  if (dados.paragens !== undefined && (!Array.isArray(dados.paragens) || dados.paragens.length > 5)) {
    return 'Podes indicar no máximo 5 paragens';
  }
  if (dados.preferencias !== undefined && (!Array.isArray(dados.preferencias) || dados.preferencias.length > 10)) {
    return 'As preferências têm de ser uma lista (máximo 10)';
  }
  return null;
};

// POST /api/boleias
// body: { origem: { local, detalhe }, destino: { local, detalhe }, paragens: [], dataHora,
//         lugaresTotal, preco, viatura, preferencias: [] }
const criarBoleia = asyncHandler(async (req, res) => {
  const dados = escolherCampos(req.body);
  const erro = validarOferta(dados);
  if (erro) return res.status(400).json({ error: erro });

  // A hora no ponto de origem é a hora de partida, se não vier preenchida
  if (dados.origem && !dados.origem.hora) dados.origem.hora = dados.dataHora;

  const boleia = await Boleia.create({ ...dados, condutor: req.user._id });
  res.status(201).json(boleia);
});

// GET /api/boleias/minhas?estado=ativa
// Boleias que o utilizador ofereceu, com o número de pedidos pendentes de cada uma
const minhasBoleias = asyncHandler(async (req, res) => {
  const filtro = { condutor: req.user._id };
  // Só aceita estados válidos (evita que ?estado[$ne]=x chegue ao MongoDB como operador)
  if (['ativa', 'cancelada', 'concluida'].includes(req.query.estado)) filtro.estado = req.query.estado;

  const boleias = await Boleia.find(filtro).sort({ dataHora: -1 }).lean();

  // Conta os pedidos pendentes de todas as boleias numa só consulta
  const pendentes = await Reserva.aggregate([
    { $match: { boleia: { $in: boleias.map((b) => b._id) }, estado: 'pendente' } },
    { $group: { _id: '$boleia', total: { $sum: 1 } } },
  ]);
  const porBoleia = new Map(pendentes.map((p) => [String(p._id), p.total]));

  res.json(boleias.map((b) => ({ ...b, pedidosPendentes: porBoleia.get(String(b._id)) || 0 })));
});

module.exports = { criarBoleia, minhasBoleias };
