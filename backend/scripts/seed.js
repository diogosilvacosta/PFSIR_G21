// Enche a base de dados do MONGO_URI (ex.: Atlas) com os dados de teste.
//
// ⚠️ Apaga TODAS as boleias, reservas e avaliações e os utilizadores @teste.ipvc.pt
// antes de criar os novos. Serve para preparar demos e testes, não para produção.
//
// Uso: npm run seed -- --confirmar
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const { seedDados } = require('../src/config/seedData');

const main = async () => {
  if (!process.argv.includes('--confirmar')) {
    console.log('Isto apaga as boleias, reservas e avaliações da base de dados do MONGO_URI.');
    console.log('Para continuar: npm run seed -- --confirmar');
    process.exit(1);
  }
  if (!process.env.MONGO_URI) {
    console.error('Falta o MONGO_URI no .env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log(`Ligado a ${mongoose.connection.host}, a criar dados de teste...`);
  await seedDados();
  await mongoose.disconnect();
};

main().catch(async (err) => {
  console.error(`Erro: ${err.message}`);
  await mongoose.disconnect();
  process.exit(1);
});