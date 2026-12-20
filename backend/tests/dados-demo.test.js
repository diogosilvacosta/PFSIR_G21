// Boleias de demonstração para a versão online
const { ligar, desligar, reporDados, IDS } = require('./ajuda');
const Boleia = require('../src/models/Boleia');
const { garantirBoleiasDemo } = require('../src/config/dadosDemo');

beforeAll(ligar);
afterAll(desligar);
beforeEach(reporDados);

test('cria boleias futuras para os condutores de teste e não as repete', async () => {
  const criadas = await garantirBoleiasDemo();
  expect(criadas).toBeGreaterThanOrEqual(9); // 3 condutores × pelo menos 3 dias

  const futuras = await Boleia.countDocuments({ condutor: IDS.ana, estado: 'ativa', dataHora: { $gt: new Date() } });
  expect(futuras).toBeGreaterThanOrEqual(3);

  // Segunda vez não cria nada (já existem)
  expect(await garantirBoleiasDemo()).toBe(0);
});

test('não volta a criar uma boleia que quem testou cancelou', async () => {
  await garantirBoleiasDemo();
  const uma = await Boleia.findOne({ condutor: IDS.rui, dataHora: { $gt: new Date() } });
  await Boleia.updateOne({ _id: uma._id }, { estado: 'cancelada' });
  await garantirBoleiasDemo();
  expect(await Boleia.countDocuments({ condutor: IDS.rui, dataHora: uma.dataHora })).toBe(1);
});
