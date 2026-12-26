// Boleias de demonstração para a versão online
const { ligar, desligar, reporDados, IDS } = require('./ajuda');
const Boleia = require('../src/models/Boleia');
const { garantirBoleiasDemo } = require('../src/config/dadosDemo');

beforeAll(ligar);
afterAll(desligar);
beforeEach(reporDados);

test('cria boleias futuras para os condutores de teste e não as repete', async () => {
  // Quantas cria depende da hora a que o teste corre: os dados de teste já têm boleias
  // para amanhã e, depois das 7h50, as de hoje já passaram. Por isso confirma-se o resultado:
  // cada condutor fica com uma boleia em cada um dos próximos 3 dias.
  expect(await garantirBoleiasDemo()).toBeGreaterThan(0);

  for (const condutor of [IDS.ana, IDS.rui, IDS.ines]) {
    for (let d = 1; d <= 3; d++) {
      const inicio = new Date();
      inicio.setDate(inicio.getDate() + d);
      inicio.setHours(0, 0, 0, 0);
      const fim = new Date(inicio);
      fim.setDate(fim.getDate() + 1);
      const n = await Boleia.countDocuments({ condutor, estado: 'ativa', dataHora: { $gte: inicio, $lt: fim } });
      expect(n).toBeGreaterThanOrEqual(1);
    }
  }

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
