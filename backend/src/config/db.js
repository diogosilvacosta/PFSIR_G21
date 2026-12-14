// Ligação ao MongoDB (Atlas, local ou em memória)
//
// - Se USE_MEMORY_DB=true ou o MONGO_URI estiver vazio, arranca uma base de dados
//   em memória (mongodb-memory-server) e enche-a com dados de teste.
//   Os dados perdem-se quando o servidor pára. Serve só para desenvolvimento.
// - Caso contrário, liga-se ao MONGO_URI (Atlas ou local), sem mudar nada no código.
const mongoose = require('mongoose');

const usarMemoria = () => process.env.USE_MEMORY_DB === 'true' || !process.env.MONGO_URI;

const connectDB = async () => {
  try {
    if (usarMemoria()) {
      // require aqui dentro: o pacote é devDependency e só é preciso neste caso
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const { seedDados } = require('./seedData');

      console.log('A arrancar base de dados em memória (a 1.ª vez descarrega o MongoDB, pode demorar)...');
      const mongod = await MongoMemoryServer.create();
      await mongoose.connect(mongod.getUri('boleipvc'));
      console.log('MongoDB em memória ligado (os dados perdem-se ao parar o servidor)');
      await seedDados();
      return;
    }

    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB ligado: ${conn.connection.host}`);
  } catch (err) {
    console.error(`Erro de ligação ao MongoDB: ${err.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
