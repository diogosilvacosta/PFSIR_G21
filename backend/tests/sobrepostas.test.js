// Pedidos de lugar com horários sobrepostos (feedback da avaliação por pares)
const { ligar, desligar, reporDados, tokenDe, pedido, IDS } = require('./ajuda');
const Boleia = require('../src/models/Boleia');
const Notificacao = require('../src/models/Notificacao');
const { sobrepoem } = require('../src/utils/horarios');

beforeAll(ligar);
afterAll(desligar);
beforeEach(reporDados);

// Amanhã: Ana Famalicão → ESTG das 7h30 às 8h25 e Rui Barcelos → ESTG das 7h50 às 8h30 (sobrepõem-se)
const daAna = () => Boleia.findOne({ 'origem.local': 'Famalicão', estado: 'ativa' });
const doRui = async () => {
  const amanha = (await daAna()).dataHora;
  return Boleia.findOne({ condutor: IDS.rui, estado: 'ativa', dataHora: { $gt: amanha } }).sort({ dataHora: 1 });
};
const daInes = () => Boleia.findOne({ condutor: IDS.ines, estado: 'ativa' }); // depois de amanhã

describe('Horários sobrepostos', () => {
  test('sobrepoem compara da partida à chegada', () => {
    const b = (h1, m1, h2, m2) => ({
      dataHora: new Date(2027, 0, 10, h1, m1),
      destino: { hora: new Date(2027, 0, 10, h2, m2) },
    });
    expect(sobrepoem(b(7, 30, 8, 25), b(7, 50, 8, 30))).toBe(true);
    expect(sobrepoem(b(7, 30, 8, 25), b(8, 25, 9, 0))).toBe(false); // uma acaba quando a outra começa
    expect(sobrepoem(b(7, 30, 8, 25), b(18, 0, 19, 0))).toBe(false);
  });

  test('avisa quando já há um pedido para um horário sobreposto', async () => {
    const diogo = pedido(await tokenDe('diogo'));
    const ana = await daAna();
    const rui = await doRui();

    expect((await diogo.post(`/api/boleias/${ana._id}/reservas`).send({ lugares: 1 })).status).toBe(201);

    const res = await diogo.post(`/api/boleias/${rui._id}/reservas`).send({ lugares: 1 });
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('PEDIDO_SOBREPOSTO');
    expect(res.body.error).toMatch(/Famalicão/);
    expect(res.body.sobrepostas).toHaveLength(1);
    expect(res.body.sobrepostas[0].boleia).toBe(String(ana._id));
  });

  test('com confirmação, o pedido avança na mesma', async () => {
    const diogo = pedido(await tokenDe('diogo'));
    await diogo.post(`/api/boleias/${(await daAna())._id}/reservas`).send({ lugares: 1 });
    const res = await diogo.post(`/api/boleias/${(await doRui())._id}/reservas`).send({ lugares: 1, confirmar: true });
    expect(res.status).toBe(201);
    expect(res.body.estado).toBe('pendente');
  });

  test('boleias noutro dia não dão aviso', async () => {
    const diogo = pedido(await tokenDe('diogo'));
    await diogo.post(`/api/boleias/${(await daAna())._id}/reservas`).send({ lugares: 1 });
    const res = await diogo.post(`/api/boleias/${(await daInes())._id}/reservas`).send({ lugares: 1 });
    expect(res.status).toBe(201);
  });

  test('um pedido cancelado já não conta', async () => {
    const diogo = pedido(await tokenDe('diogo'));
    const primeiro = await diogo.post(`/api/boleias/${(await daAna())._id}/reservas`).send({ lugares: 1 });
    await diogo.patch(`/api/reservas/${primeiro.body._id}/cancelar`);
    const res = await diogo.post(`/api/boleias/${(await doRui())._id}/reservas`).send({ lugares: 1 });
    expect(res.status).toBe(201);
  });

  test('não pode pedir lugar se à mesma hora for ele o condutor', async () => {
    const ana = await daAna();
    await Boleia.create({
      condutor: IDS.diogo,
      origem: { local: 'Braga', hora: ana.dataHora },
      destino: { local: 'ESTG - Viana do Castelo', hora: new Date(ana.dataHora.getTime() + 60 * 60 * 1000) },
      dataHora: ana.dataHora,
      lugaresTotal: 3,
      preco: 4,
    });
    const diogo = pedido(await tokenDe('diogo'));
    const res = await diogo.post(`/api/boleias/${ana._id}/reservas`).send({ lugares: 1, confirmar: true });
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('CONDUTOR_A_MESMA_HORA');
  });

  test('ao aceitar um pedido, o passageiro é avisado dos outros pendentes à mesma hora', async () => {
    const diogo = pedido(await tokenDe('diogo'));
    const pedidoAna = await diogo.post(`/api/boleias/${(await daAna())._id}/reservas`).send({ lugares: 1 });
    await diogo.post(`/api/boleias/${(await doRui())._id}/reservas`).send({ lugares: 1, confirmar: true });

    const ana = pedido(await tokenDe('ana'));
    expect((await ana.patch(`/api/reservas/${pedidoAna.body._id}/aceitar`)).status).toBe(200);

    const aviso = await Notificacao.findOne({ destinatario: IDS.diogo, tipo: 'sobreposta' });
    expect(aviso).not.toBeNull();
    expect(aviso.texto).toMatch(/Barcelos/);
    expect(aviso.link).toBe('reservas.html');
  });

  test('sem outros pedidos à mesma hora, não há aviso ao aceitar', async () => {
    const diogo = pedido(await tokenDe('diogo'));
    const pedidoAna = await diogo.post(`/api/boleias/${(await daAna())._id}/reservas`).send({ lugares: 1 });
    await pedido(await tokenDe('ana')).patch(`/api/reservas/${pedidoAna.body._id}/aceitar`);
    expect(await Notificacao.countDocuments({ destinatario: IDS.diogo, tipo: 'sobreposta' })).toBe(0);
  });
});
