// Ecrã 04 - oferecer boleia e gerir as boleias do condutor
const { ligar, desligar, reporDados, tokenDe, pedido, daquiA, IDS } = require('./ajuda');
const Boleia = require('../src/models/Boleia');
const Reserva = require('../src/models/Reserva');
const User = require('../src/models/User');

beforeAll(ligar);
afterAll(desligar);
beforeEach(reporDados);

const oferta = () => ({
  origem: { local: 'Ponte de Lima', detalhe: 'Largo de Camões' },
  destino: { local: 'ESTG - Viana do Castelo' },
  dataHora: daquiA(3),
  lugaresTotal: 3,
  preco: 2,
  viatura: 'Fiat Punto',
  preferencias: ['Não fumador'],
});

describe('Oferecer boleia', () => {
  test('cria a boleia com o utilizador como condutor e todos os lugares livres', async () => {
    const res = await pedido(await tokenDe('diogo')).post('/api/boleias').send(oferta());
    expect(res.status).toBe(201);
    expect(res.body.condutor).toBe(IDS.diogo);
    expect(res.body.lugaresLivres).toBe(3);
    expect(res.body.estado).toBe('ativa');
  });

  test('ignora condutor, lugares livres e estado enviados pelo cliente', async () => {
    const res = await pedido(await tokenDe('diogo'))
      .post('/api/boleias')
      .send({ ...oferta(), condutor: IDS.ana, lugaresLivres: 50, estado: 'concluida' });
    expect(res.body).toMatchObject({ condutor: IDS.diogo, lugaresLivres: 3, estado: 'ativa' });
  });

  test.each([
    ['data no passado', { dataHora: '2020-01-01T08:00:00Z' }],
    ['origem igual ao destino', { destino: { local: 'ponte de lima' } }],
    ['preço acima de 50 €', { preco: 80 }],
    ['preço negativo', { preco: -1 }],
    ['mais de 8 lugares', { lugaresTotal: 9 }],
    ['origem em formato errado', { origem: 'Ponte de Lima' }],
  ])('recusa %s', async (_, alteracao) => {
    const res = await pedido(await tokenDe('diogo')).post('/api/boleias').send({ ...oferta(), ...alteracao });
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });

  test('as minhas boleias trazem o número de pedidos pendentes', async () => {
    const boleia = await Boleia.findOne({ condutor: IDS.ana, estado: 'ativa' });
    await pedido(await tokenDe('diogo')).post(`/api/boleias/${boleia._id}/reservas`).send({});
    const res = await pedido(await tokenDe('ana')).get('/api/boleias/minhas?estado=ativa');
    expect(res.status).toBe(200);
    expect(res.body.find((b) => String(b._id) === String(boleia._id)).pedidosPendentes).toBe(1);
  });
});

describe('Gerir boleia', () => {
  test('só o condutor edita', async () => {
    const boleia = await Boleia.findOne({ condutor: IDS.ana, estado: 'ativa' });
    const res = await pedido(await tokenDe('diogo')).patch(`/api/boleias/${boleia._id}`).send({ preco: 1 });
    expect(res.status).toBe(403);
  });

  test('não deixa baixar os lugares abaixo dos já ocupados', async () => {
    const boleia = await Boleia.findOne({ condutor: IDS.ana, estado: 'ativa' });
    const r = await pedido(await tokenDe('diogo')).post(`/api/boleias/${boleia._id}/reservas`).send({ lugares: 2 });
    const ana = pedido(await tokenDe('ana'));
    await ana.patch(`/api/reservas/${r.body._id}/aceitar`);

    expect((await ana.patch(`/api/boleias/${boleia._id}`).send({ lugaresTotal: 1 })).status).toBe(409);
    const ok = await ana.patch(`/api/boleias/${boleia._id}`).send({ lugaresTotal: 4 });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ lugaresTotal: 4, lugaresLivres: 2 });
  });

  test('cancelar a boleia cancela as reservas pendentes e aceites', async () => {
    const boleia = await Boleia.findOne({ condutor: IDS.ana, estado: 'ativa' });
    await pedido(await tokenDe('diogo')).post(`/api/boleias/${boleia._id}/reservas`).send({});
    await pedido(await tokenDe('ines')).post(`/api/boleias/${boleia._id}/reservas`).send({});

    const res = await pedido(await tokenDe('ana')).patch(`/api/boleias/${boleia._id}/cancelar`);
    expect(res.status).toBe(200);
    expect(res.body.reservasCanceladas).toBe(2);
    expect(await Reserva.countDocuments({ boleia: boleia._id, estado: { $ne: 'cancelada' } })).toBe(0);
  });

  test('só conclui depois da hora de partida e conta mais uma boleia dada', async () => {
    const boleia = await Boleia.findOne({ condutor: IDS.ana, estado: 'ativa' });
    const ana = pedido(await tokenDe('ana'));
    expect((await ana.patch(`/api/boleias/${boleia._id}/concluir`)).status).toBe(400);

    await Boleia.updateOne({ _id: boleia._id }, { dataHora: new Date(Date.now() - 60000) });
    const antes = (await User.findById(IDS.ana)).boleiasDadas;
    expect((await ana.patch(`/api/boleias/${boleia._id}/concluir`)).status).toBe(200);
    expect((await User.findById(IDS.ana)).boleiasDadas).toBe(antes + 1);
  });
});
