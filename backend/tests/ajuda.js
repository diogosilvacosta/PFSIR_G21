// Funções partilhadas pelos testes: base de dados em memória, dados de teste e login
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { seedDados, IDS, PASSWORD_TESTE } = require('../src/config/seedData');

let mongod;

// Arranca um MongoDB em memória só para este ficheiro de testes
const ligar = async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri('boleipvc-testes'));
};

const desligar = async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
};

// Repõe os dados de teste (4 utilizadores, boleias futuras e já feitas) antes de cada teste
const reporDados = async () => {
  await mongoose.connection.db.dropDatabase();
  await mongoose.connection.syncIndexes(); // os índices únicos (reservas, avaliações) têm de existir
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  await seedDados();
  log.mockRestore();
};

// Faz login e devolve o token
const tokenDe = async (nome) => {
  const res = await request(app).post('/api/auth/login').send({ email: `${nome}@teste.ipvc.pt`, password: PASSWORD_TESTE });
  if (res.status !== 200) throw new Error(`Login de ${nome} falhou: ${res.status}`);
  return res.body.token;
};

// Atalho para pedidos autenticados: pedido(token).get('/api/...')
const pedido = (token) => {
  const agente = request(app);
  const comToken = (metodo) => (url) => agente[metodo](url).set('Authorization', `Bearer ${token}`);
  return { get: comToken('get'), post: comToken('post'), patch: comToken('patch') };
};

// Uma data daqui a `dias` dias às 8h (para criar boleias no futuro)
const daquiA = (dias) => {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(8, 0, 0, 0);
  return d.toISOString();
};

module.exports = { app, ligar, desligar, reporDados, tokenDe, pedido, daquiA, IDS };
