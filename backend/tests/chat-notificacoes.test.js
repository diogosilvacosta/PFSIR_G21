// Ecrã 05 - chat por boleia e notificações (pela API; o tempo real está em tempo-real.test.js)
const { ligar, desligar, reporDados, tokenDe, pedido, IDS } = require('./ajuda');
const Boleia = require('../src/models/Boleia');

beforeAll(ligar);
afterAll(desligar);
beforeEach(reporDados);

// Diogo pede lugar na boleia de amanhã da Ana, para os dois poderem conversar
const prepararConversa = async () => {
  const boleia = await Boleia.findOne({ condutor: IDS.ana, estado: 'ativa' });
  const diogo = pedido(await tokenDe('diogo'));
  const ana = pedido(await tokenDe('ana'));
  const reserva = await diogo.post(`/api/boleias/${boleia._id}/reservas`).send({});
  return { boleia, diogo, ana, reserva: reserva.body };
};

describe('Chat', () => {
  test('condutor e passageiro trocam mensagens e veem o histórico por ordem', async () => {
    const { boleia, diogo, ana } = await prepararConversa();
    expect((await diogo.post(`/api/boleias/${boleia._id}/mensagens`).send({ texto: 'Olá!' })).status).toBe(201);
    await ana.post(`/api/boleias/${boleia._id}/mensagens`).send({ texto: 'Olá, até amanhã' });

    const res = await ana.get(`/api/boleias/${boleia._id}/mensagens`);
    expect(res.status).toBe(200);
    expect(res.body.mensagens.map((m) => m.texto)).toEqual(['Olá!', 'Olá, até amanhã']);
    expect(res.body.mensagens[0].autor.nome).toBe('Diogo Silva');
  });

  test('quem não participa na boleia não lê nem escreve', async () => {
    const { boleia } = await prepararConversa();
    const rui = pedido(await tokenDe('rui'));
    expect((await rui.get(`/api/boleias/${boleia._id}/mensagens`)).status).toBe(403);
    expect((await rui.post(`/api/boleias/${boleia._id}/mensagens`).send({ texto: 'oi' })).status).toBe(403);
  });

  test('passageiro que cancelou deixa de ter acesso', async () => {
    const { boleia, diogo, reserva } = await prepararConversa();
    await diogo.patch(`/api/reservas/${reserva._id}/cancelar`);
    expect((await diogo.get(`/api/boleias/${boleia._id}/mensagens`)).status).toBe(403);
  });

  test('recusa mensagens vazias ou com mais de 1000 caracteres', async () => {
    const { boleia, diogo } = await prepararConversa();
    expect((await diogo.post(`/api/boleias/${boleia._id}/mensagens`).send({ texto: '   ' })).status).toBe(400);
    expect((await diogo.post(`/api/boleias/${boleia._id}/mensagens`).send({ texto: 'a'.repeat(1001) })).status).toBe(400);
    expect((await diogo.post(`/api/boleias/${boleia._id}/mensagens`).send({ texto: { $gt: '' } })).status).toBe(400);
  });

  test('as conversas mostram a última mensagem', async () => {
    const { boleia, diogo } = await prepararConversa();
    await diogo.post(`/api/boleias/${boleia._id}/mensagens`).send({ texto: 'primeira' });
    await diogo.post(`/api/boleias/${boleia._id}/mensagens`).send({ texto: 'última' });
    const res = await diogo.get('/api/conversas');
    const conversa = res.body.find((c) => String(c.boleia._id) === String(boleia._id));
    expect(conversa.ultimaMensagem.texto).toBe('última');
    expect(conversa.souCondutor).toBe(false);
  });
});

describe('Notificações', () => {
  test('o condutor é avisado do pedido e o passageiro da resposta', async () => {
    const { diogo, ana, reserva } = await prepararConversa();
    const daAna = await ana.get('/api/notificacoes');
    expect(daAna.body.porLer).toBe(1);
    expect(daAna.body.notificacoes[0]).toMatchObject({ tipo: 'pedido', lida: false });
    expect(daAna.body.notificacoes[0].texto).toMatch(/Diogo Silva pediu lugar/);

    await ana.patch(`/api/reservas/${reserva._id}/aceitar`);
    const doDiogo = await diogo.get('/api/notificacoes');
    expect(doDiogo.body.notificacoes[0].tipo).toBe('aceite');
  });

  test('cancelar a boleia avisa os passageiros', async () => {
    const { boleia, diogo, ana } = await prepararConversa();
    await ana.patch(`/api/boleias/${boleia._id}/cancelar`);
    const res = await diogo.get('/api/notificacoes');
    expect(res.body.notificacoes[0].tipo).toBe('boleia-cancelada');
  });

  test('uma mensagem avisa os outros participantes, não o autor', async () => {
    const { boleia, diogo, ana } = await prepararConversa();
    await diogo.post(`/api/boleias/${boleia._id}/mensagens`).send({ texto: 'Olá!' });
    expect((await ana.get('/api/notificacoes')).body.notificacoes[0].tipo).toBe('mensagem');
    expect((await diogo.get('/api/notificacoes')).body.notificacoes.some((n) => n.tipo === 'mensagem')).toBe(false);
  });

  test('marcar como lidas, e ninguém marca as notificações dos outros', async () => {
    const { diogo, ana } = await prepararConversa();
    const notificacao = (await ana.get('/api/notificacoes')).body.notificacoes[0];
    expect((await diogo.patch(`/api/notificacoes/${notificacao._id}/lida`)).status).toBe(404);
    expect((await ana.patch(`/api/notificacoes/${notificacao._id}/lida`)).body.lida).toBe(true);

    expect((await ana.patch('/api/notificacoes/lidas')).status).toBe(200);
    expect((await ana.get('/api/notificacoes')).body.porLer).toBe(0);
  });
});
