// Configuração da aplicação Express (middleware e rotas)
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || '*' }));
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: 'API BoleIPVC - rede de boleias da comunidade IPVC' });
});

// As rotas da API entram aqui, por exemplo:
// app.use('/api/boleias', require('./routes/boleiaRoutes'));

// Rotas que não existem
app.use((req, res) => {
  res.status(404).json({ error: `Rota não encontrada: ${req.method} ${req.originalUrl}` });
});

module.exports = app;
