// Ponto de entrada da API BoleIPVC
require('dotenv').config({ path: __dirname + '/.env' });
const http = require('http');
const app = require('./src/app');
const connectDB = require('./src/config/db');
const { iniciarTempoReal } = require('./src/realtime/socket');
const { iniciarDadosDemo } = require('./src/config/dadosDemo');

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  // O Express e o Socket.IO partilham o mesmo servidor HTTP (e a mesma porta)
  const servidor = http.createServer(app);
  iniciarTempoReal(servidor);
  iniciarDadosDemo(); // só com DADOS_DEMO=true (versão online para testes)
  servidor.listen(PORT, () => console.log(`BoleIPVC API a correr na porta ${PORT}`));
});
