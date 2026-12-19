// Configuração da aplicação Express (middleware e rotas)
const path = require('path');
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || '*' }));
app.use(express.json());

// O frontend (HTML, CSS e JS) é servido pelo mesmo servidor: http://localhost:5000
app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));

app.get('/api', (req, res) => {
  res.json({ message: 'API BoleIPVC - rede de boleias da comunidade IPVC' });
});

// Rotas da API
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/boleias', require('./routes/boleiaRoutes'));
app.use('/api/reservas', require('./routes/reservaRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/avaliacoes', require('./routes/avaliacaoRoutes'));
app.use('/api/conversas', require('./routes/conversaRoutes'));
app.use('/api/mobilidade', require('./routes/mobilidadeRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use('/api/notificacoes', require('./routes/notificacaoRoutes'));

// Rotas que não existem
app.use((req, res) => {
  res.status(404).json({ error: `Rota não encontrada: ${req.method} ${req.originalUrl}` });
});

// Tratamento de erros (tem de ter 4 argumentos para o Express o reconhecer)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  // Ids mal formados (ex.: /api/boleias/abc) e valores do tipo errado
  if (err.name === 'CastError') {
    const campo = err.path === '_id' ? 'Id' : `Valor de "${err.path}"`;
    return res.status(400).json({ error: `${campo} inválido` });
  }
  // Erros de validação do Mongoose: junta as mensagens de cada campo numa frase
  // em vez de devolver o texto interno em inglês ("Boleia validation failed: ...")
  if (err.name === 'ValidationError') {
    const mensagens = Object.values(err.errors).map((e) => {
      if (e.name === 'CastError' || e.kind === 'ObjectExpectedError') return `"${e.path}" tem um formato inválido`;
      if (e.kind === 'required') return `"${e.path}" é obrigatório`;
      if (e.kind === 'min') return `"${e.path}" tem de ser pelo menos ${e.properties.min}`;
      if (e.kind === 'max') return `"${e.path}" não pode passar de ${e.properties.max}`;
      if (e.kind === 'enum') return `"${e.path}" tem um valor que não é permitido`;
      if (e.kind === 'maxlength') return `"${e.path}" é demasiado longo`;
      return e.message;
    });
    return res.status(400).json({ error: mensagens.join('; ') });
  }
  // JSON mal formado no corpo do pedido
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'O corpo do pedido não é JSON válido' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Já existe um registo igual (ex.: já reservaste ou já avaliaste)' });
  }
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

module.exports = app;
