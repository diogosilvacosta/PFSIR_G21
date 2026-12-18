// Controllers do chat (ecrã 05): uma conversa por boleia entre o condutor e os passageiros
const mongoose = require('mongoose');
const Boleia = require('../models/Boleia');
const Reserva = require('../models/Reserva');
const Mensagem = require('../models/Mensagem');
require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { participantesDaBoleia } = require('../utils/participantes');
const { paraBoleia } = require('../realtime/socket');
const { notificar } = require('../utils/notificar');

const POR_PAGINA = 50;

// Carrega a boleia e confirma que o utilizador participa nela (condutor ou passageiro ativo)
const carregarConversa = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ error: 'Id inválido' });
    return null;
  }
  const boleia = await Boleia.findById(req.params.id).populate('condutor', 'nome');
  if (!boleia || !boleia.condutor) {
    res.status(404).json({ error: 'Boleia não encontrada' });
    return null;
  }
  const participantes = await participantesDaBoleia(boleia);
  if (!participantes.includes(String(req.user._id))) {
    res.status(403).json({ error: 'Só o condutor e os passageiros desta boleia podem ver o chat' });
    return null;
  }
  return { boleia, participantes };
};

// GET /api/boleias/:id/mensagens?antes=<data>
// As últimas 50 mensagens (ou as 50 antes de uma data, para carregar mais), da mais antiga para a mais recente
const listarMensagens = asyncHandler(async (req, res) => {
  const conversa = await carregarConversa(req, res);
  if (!conversa) return;

  const filtro = { boleia: conversa.boleia._id };
  const antes = typeof req.query.antes === 'string' ? new Date(req.query.antes) : null;
  if (antes && !Number.isNaN(antes.getTime())) filtro.createdAt = { $lt: antes };

  const mensagens = await Mensagem.find(filtro)
    .sort({ createdAt: -1 })
    .limit(POR_PAGINA)
    .populate('autor', 'nome')
    .lean();

  res.json({
    boleia: {
      _id: conversa.boleia._id,
      origem: conversa.boleia.origem.local,
      destino: conversa.boleia.destino.local,
      dataHora: conversa.boleia.dataHora,
      estado: conversa.boleia.estado,
      condutor: conversa.boleia.condutor,
    },
    mensagens: mensagens.reverse(),
    haMais: mensagens.length === POR_PAGINA,
  });
});

// POST /api/boleias/:id/mensagens   body: { texto }
// Guarda a mensagem e envia-a logo a quem tem o chat aberto (Socket.IO)
const enviarMensagem = asyncHandler(async (req, res) => {
  const texto = typeof req.body.texto === 'string' ? req.body.texto.trim() : '';
  if (!texto) return res.status(400).json({ error: 'A mensagem está vazia' });
  if (texto.length > 1000) return res.status(400).json({ error: 'A mensagem pode ter no máximo 1000 caracteres' });

  const conversa = await carregarConversa(req, res);
  if (!conversa) return;
  const { boleia, participantes } = conversa;
  if (boleia.estado === 'cancelada') {
    return res.status(400).json({ error: 'Esta boleia foi cancelada, já não dá para enviar mensagens' });
  }

  const mensagem = await Mensagem.create({ boleia: boleia._id, autor: req.user._id, texto });
  await mensagem.populate('autor', 'nome');

  paraBoleia(boleia._id, 'mensagem', mensagem);

  // Os outros participantes recebem uma notificação
  const rota = `${boleia.origem.local} → ${boleia.destino.local}`;
  await Promise.all(
    participantes
      .filter((id) => id !== String(req.user._id))
      .map((id) =>
        notificar(id, {
          tipo: 'mensagem',
          texto: `${req.user.nome} (${rota}): ${texto.length > 80 ? `${texto.slice(0, 80)}…` : texto}`,
          link: `chat.html?boleia=${boleia._id}`,
          boleia: boleia._id,
        })
      )
  );

  res.status(201).json(mensagem);
});

// GET /api/conversas
// As boleias onde participo (como condutor ou passageiro ativo), com a última mensagem de cada
const minhasConversas = asyncHandler(async (req, res) => {
  const eu = req.user._id;
  const comoPassageiro = await Reserva.find({ passageiro: eu, estado: { $in: ['pendente', 'aceite'] } }).distinct('boleia');
  const boleias = await Boleia.find({
    estado: { $ne: 'cancelada' },
    $or: [{ condutor: eu }, { _id: { $in: comoPassageiro } }],
  })
    .sort({ dataHora: -1 })
    .limit(30)
    .populate('condutor', 'nome')
    .lean();

  const ultimas = await Mensagem.aggregate([
    { $match: { boleia: { $in: boleias.map((b) => b._id) } } },
    { $sort: { createdAt: -1 } },
    { $group: { _id: '$boleia', texto: { $first: '$texto' }, autor: { $first: '$autor' }, createdAt: { $first: '$createdAt' } } },
  ]);
  const porBoleia = new Map(ultimas.map((m) => [String(m._id), m]));

  const conversas = boleias
    .filter((b) => b.condutor)
    .map((b) => ({
      boleia: { _id: b._id, origem: b.origem.local, destino: b.destino.local, dataHora: b.dataHora, estado: b.estado },
      condutor: b.condutor,
      souCondutor: String(b.condutor._id) === String(eu),
      ultimaMensagem: porBoleia.get(String(b._id)) || null,
    }))
    // Primeiro as conversas com mensagens mais recentes
    .sort((a, b) => new Date(b.ultimaMensagem?.createdAt || 0) - new Date(a.ultimaMensagem?.createdAt || 0));

  res.json(conversas);
});

module.exports = { listarMensagens, enviarMensagem, minhasConversas };
