// Ponto de entrada da API BoleIPVC
require('dotenv').config({ path: __dirname + '/.env' });
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`BoleIPVC API a correr na porta ${PORT}`));
});
