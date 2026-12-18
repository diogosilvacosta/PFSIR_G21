// Controllers do perfil (ecrã 06): dados do utilizador, estatísticas e avaliações recebidas
const mongoose = require('mongoose');
const User = require('../models/User');
const Boleia = require('../models/Boleia');
const Reserva = require('../models/Reserva');
const Avaliacao = require('../models/Avaliacao');
const asyncHandler = require('../utils/asyncHandler');

// Campos que qualquer utilizador pode ver (o email só aparece no próprio perfil)
const CAMPOS_PUBLICOS = 'nome tipo curso ano bio emailVerificado avaliacaoMedia totalAvaliacoes boleiasDadas createdAt';
const CAMPOS_EDITAVEIS = ['nome', 'curso', 'ano', 'bio'];

const POR_PAGINA = 10;

// Junta os dados do utilizador com as estatísticas e as últimas avaliações
const montarPerfil = async (userId, { incluirEmail = false } = {}) => {
  const campos = incluirEmail ? `${CAMPOS_PUBLICOS} email` : CAMPOS_PUBLICOS;
  const user = await User.findById(userId).select(campos).lean();
  if (!user) return null;

  const id = user._id;
  const [porPapel, distribuicao, ultimas, boleiasComoPassageiro, boleiasAtivas] = await Promise.all([
    // Média e total separados por papel (como condutor / como passageiro)
    Avaliacao.aggregate([
      { $match: { avaliado: id } },
      { $group: { _id: '$papel', media: { $avg: '$estrelas' }, total: { $sum: 1 } } },
    ]),
    // Quantas avaliações de 1, 2, 3, 4 e 5 estrelas (para as barras do perfil)
    Avaliacao.aggregate([
      { $match: { avaliado: id } },
      { $group: { _id: '$estrelas', total: { $sum: 1 } } },
    ]),
    Avaliacao.find({ avaliado: id })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('autor', 'nome')
      .lean(),
    Reserva.countDocuments({ passageiro: id, estado: 'aceite' }),
    Boleia.countDocuments({ condutor: id, estado: 'ativa', dataHora: { $gte: new Date() } }),
  ]);

  const papel = (nome) => {
    const p = porPapel.find((x) => x._id === nome);
    return { media: p ? Math.round(p.media * 10) / 10 : 0, total: p ? p.total : 0 };
  };
  const estrelas = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const d of distribuicao) estrelas[d._id] = d.total;

  return {
    ...user,
    estatisticas: {
      comoCondutor: papel('condutor'),
      comoPassageiro: papel('passageiro'),
      distribuicao: estrelas,
      boleiasComoPassageiro,
      boleiasAtivas,
    },
    ultimasAvaliacoes: ultimas,
  };
};

// GET /api/users/eu - o meu perfil (inclui o email)
const meuPerfil = asyncHandler(async (req, res) => {
  const perfil = await montarPerfil(req.user._id, { incluirEmail: true });
  if (!perfil) return res.status(404).json({ error: 'Utilizador não encontrado' });
  res.json(perfil);
});

// GET /api/users/:id - perfil público de outro utilizador
const obterPerfil = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Id inválido' });
  const perfil = await montarPerfil(req.params.id);
  if (!perfil) return res.status(404).json({ error: 'Utilizador não encontrado' });
  res.json(perfil);
});

// PATCH /api/users/eu   body: { nome, curso, ano, bio }
// O email, a média e o nº de boleias não se editam aqui (são calculados pelo servidor).
const editarPerfil = asyncHandler(async (req, res) => {
  const dados = {};
  for (const campo of CAMPOS_EDITAVEIS) {
    if (req.body[campo] !== undefined) dados[campo] = req.body[campo];
  }
  if (Object.keys(dados).length === 0) {
    return res.status(400).json({ error: `Nada para alterar (campos possíveis: ${CAMPOS_EDITAVEIS.join(', ')})` });
  }
  if (dados.nome !== undefined && String(dados.nome).trim().length < 2) {
    return res.status(400).json({ error: 'O nome tem de ter pelo menos 2 letras' });
  }

  const user = await User.findByIdAndUpdate(req.user._id, dados, { new: true, runValidators: true })
    .select(`${CAMPOS_PUBLICOS} email`);
  if (!user) return res.status(404).json({ error: 'Utilizador não encontrado' });
  res.json(user);
});

// GET /api/users/:id/avaliacoes?papel=condutor&pagina=1 - todas as avaliações recebidas, por páginas
const avaliacoesRecebidas = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'Id inválido' });

  const filtro = { avaliado: id };
  // Só aceita os dois valores possíveis (evita que ?papel[$ne]=x chegue ao MongoDB como operador)
  if (['condutor', 'passageiro'].includes(req.query.papel)) filtro.papel = req.query.papel;
  const pagina = Math.max(1, parseInt(req.query.pagina, 10) || 1);

  const [avaliacoes, total] = await Promise.all([
    Avaliacao.find(filtro)
      .sort({ createdAt: -1 })
      .skip((pagina - 1) * POR_PAGINA)
      .limit(POR_PAGINA)
      .populate('autor', 'nome')
      .populate('boleia', 'origem.local destino.local dataHora')
      .lean(),
    Avaliacao.countDocuments(filtro),
  ]);

  res.json({ avaliacoes, total, pagina, paginas: Math.ceil(total / POR_PAGINA) });
});

module.exports = { meuPerfil, obterPerfil, editarPerfil, avaliacoesRecebidas };
