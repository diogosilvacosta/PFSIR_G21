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
app.use('/api/boleias', require('./routes/boleiaRoutes'));
app.use('/api/reservas', require('./routes/reservaRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/avaliacoes', require('./routes/avaliacaoRoutes'));

// Rotas que não existem
app.use((req, res) => {
  res.status(404).json({ error: `Rota não encontrada: ${req.method} ${req.originalUrl}` });
});

// Tratamento de erros (tem de ter 4 argumentos para o Express o reconhecer)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ error: err.message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Já existe um registo igual (ex.: já reservaste ou já avaliaste)' });
  }
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

module.exports = app;
