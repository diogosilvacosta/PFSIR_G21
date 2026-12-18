// Controllers da autenticação (ecrã 01 - registo e login)
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { criarToken } = require('../utils/token');

// Só estes campos podem ser enviados no registo (o resto, ex.: avaliacaoMedia, é da app)
const CAMPOS_REGISTO = ['nome', 'email', 'password', 'tipo', 'curso', 'ano'];

const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

const respostaSessao = (user) => ({ token: criarToken(user._id), user });

// POST /api/auth/registo   body: { nome, email, password, tipo?, curso?, ano? }
const registo = asyncHandler(async (req, res) => {
  const dados = {};
  for (const campo of CAMPOS_REGISTO) {
    if (req.body[campo] !== undefined && req.body[campo] !== '') dados[campo] = req.body[campo];
  }

  if (typeof dados.password !== 'string' || dados.password.length < 8) {
    return res.status(400).json({ error: 'A password tem de ter pelo menos 8 caracteres' });
  }
  if (await User.exists({ email: texto(dados.email).toLowerCase() })) {
    return res.status(409).json({ error: 'Já existe uma conta com esse email' });
  }

  const user = await User.create(dados);
  res.status(201).json(respostaSessao(user));
});

// POST /api/auth/login   body: { email, password }
const login = asyncHandler(async (req, res) => {
  const email = texto(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) return res.status(400).json({ error: 'Indica o email e a password' });

  const user = await User.findOne({ email }).select('+password');
  // A mesma mensagem nos dois casos, para não revelar que emails estão registados.
  // Contas antigas sem password (criadas antes do login existir) também não entram.
  if (!user || !user.password || !(await user.passwordCorreta(password))) {
    return res.status(401).json({ error: 'Email ou password errados' });
  }

  res.json(respostaSessao(user));
});

// GET /api/auth/eu - quem está autenticado (o frontend usa para mostrar o nome no topo)
const eu = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json(user);
});

module.exports = { registo, login, eu };
