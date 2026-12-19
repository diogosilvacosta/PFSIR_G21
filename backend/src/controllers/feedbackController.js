// Controllers do questionário de feedback (evidências do teste com utilizadores e da avaliação por pares)
const Feedback = require('../models/Feedback');
const { TAREFAS } = require('../models/Feedback');
const asyncHandler = require('../utils/asyncHandler');

const CAMPOS = ['contexto', 'perfil', 'frequencia', 'tarefas', 'facilidade', 'utilidade', 'recomendaria', 'gostou', 'dificuldades', 'sugestoes'];

// POST /api/feedback - guarda uma resposta (sem o utilizador)
const enviarFeedback = asyncHandler(async (req, res) => {
  const dados = {};
  for (const campo of CAMPOS) if (req.body[campo] !== undefined && req.body[campo] !== '') dados[campo] = req.body[campo];

  // Tarefas: só as conhecidas e sem repetidas
  dados.tarefas = Array.isArray(dados.tarefas) ? [...new Set(dados.tarefas.filter((t) => TAREFAS.includes(t)))] : [];
  for (const campo of ['gostou', 'dificuldades', 'sugestoes']) {
    if (dados[campo] !== undefined && typeof dados[campo] !== 'string') delete dados[campo];
  }

  await Feedback.create(dados);
  res.status(201).json({ ok: true });
});

const media = (lista, campo) =>
  lista.length ? Math.round((lista.reduce((s, f) => s + f[campo], 0) / lista.length) * 10) / 10 : 0;

// NPS: % que dá 9-10 menos % que dá 0-6
const nps = (lista) => {
  if (!lista.length) return 0;
  const promotores = lista.filter((f) => f.recomendaria >= 9).length;
  const detratores = lista.filter((f) => f.recomendaria <= 6).length;
  return Math.round(((promotores - detratores) / lista.length) * 100);
};

const contar = (lista, campo) =>
  lista.reduce((acc, f) => {
    acc[f[campo]] = (acc[f[campo]] || 0) + 1;
    return acc;
  }, {});

// GET /api/feedback/resumo?contexto=teste-utilizadores
// Resultados agregados e comentários (sem nomes) para o relatório e o pitch final
const resumoFeedback = asyncHandler(async (req, res) => {
  const filtro = {};
  if (['avaliacao-pares', 'teste-utilizadores'].includes(req.query.contexto)) filtro.contexto = req.query.contexto;
  const lista = await Feedback.find(filtro).sort({ createdAt: -1 }).lean();

  const tarefas = Object.fromEntries(
    TAREFAS.map((t) => [t, lista.length ? Math.round((100 * lista.filter((f) => f.tarefas.includes(t)).length) / lista.length) : 0])
  );
  const comentarios = (campo) => lista.map((f) => f[campo]).filter(Boolean);

  res.json({
    respostas: lista.length,
    porContexto: contar(lista, 'contexto'),
    porPerfil: contar(lista, 'perfil'),
    porFrequencia: contar(lista, 'frequencia'),
    facilidade: media(lista, 'facilidade'),
    utilidade: media(lista, 'utilidade'),
    recomendaria: media(lista, 'recomendaria'),
    nps: nps(lista),
    tarefasConcluidas: tarefas, // % de pessoas que conseguiram cada tarefa
    gostou: comentarios('gostou'),
    dificuldades: comentarios('dificuldades'),
    sugestoes: comentarios('sugestoes'),
  });
});

module.exports = { enviarFeedback, resumoFeedback };
