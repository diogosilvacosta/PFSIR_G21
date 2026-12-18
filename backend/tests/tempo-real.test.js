// Tempo real (Socket.IO): servidor a sério numa porta livre e clientes como os do browser
const http = require('http');
const { io: cliente } = require('socket.io-client');
const { app, ligar, desligar, reporDados, tokenDe, pedido, IDS } = require('./ajuda');
const { iniciarTempoReal } = require('../src/realtime/socket');
const Boleia = require('../src/models/Boleia');

let servidor;
let url;
const abertos = [];

beforeAll(async () => {
  await ligar();
  servidor = http.createServer(app);
  iniciarTempoReal(servidor);
  await new Promise((ok) => servidor.listen(0, ok));
  url = `http://localhost:${servidor.address().port}`;
});

afterAll(async () => {
  await new Promise((ok) => servidor.close(ok));
  await desligar();
});

beforeEach(reporDados);
afterEach(() => abertos.splice(0).forEach((s) => s.close()));

const ligarComo = (token) =>
  new Promise((ok, falha) => {
    const s = cliente(url, { auth: { token }, reconnection: false, transports: ['websocket'] });
    abertos.push(s);
    s.on('connect', () => ok(s));
    s.on('connect_error', falha);
  });

// Espera por um evento (falha se não chegar a tempo)
const esperar = (socket, evento, ms = 3000) =>
  new Promise((ok, falha) => {
    const t = setTimeout(() => falha(new Error(`'${evento}' não chegou`)), ms);
    socket.once(evento, (dados) => {
      clearTimeout(t);
      ok(dados);
    });
  });

const entrar = (socket, boleiaId) => new Promise((ok) => socket.emit('entrar-boleia', boleiaId, ok));

test('recusa ligações sem token válido', async () => {
  await expect(ligarComo('token-falso')).rejects.toThrow(/Sessão/);
});

test('o condutor recebe a notificação do pedido na hora', async () => {
  const boleia = await Boleia.findOne({ condutor: IDS.ana, estado: 'ativa' });
  const socketAna = await ligarComo(await tokenDe('ana'));
  const chegou = esperar(socketAna, 'notificacao');

  await pedido(await tokenDe('diogo')).post(`/api/boleias/${boleia._id}/reservas`).send({});
  expect(await chegou).toMatchObject({ tipo: 'pedido' });
});

test('as mensagens chegam a quem tem o chat aberto, e só a quem participa', async () => {
  const boleia = await Boleia.findOne({ condutor: IDS.ana, estado: 'ativa' });
  const tokenDiogo = await tokenDe('diogo');
  await pedido(tokenDiogo).post(`/api/boleias/${boleia._id}/reservas`).send({});

  const socketAna = await ligarComo(await tokenDe('ana'));
  const socketRui = await ligarComo(await tokenDe('rui'));
  expect(await entrar(socketAna, String(boleia._id))).toEqual({ ok: true });
  expect(await entrar(socketRui, String(boleia._id))).toEqual({ ok: false });

  let ruiRecebeu = false;
  socketRui.on('mensagem', () => (ruiRecebeu = true));
  const chegou = esperar(socketAna, 'mensagem');

  await pedido(tokenDiogo).post(`/api/boleias/${boleia._id}/mensagens`).send({ texto: 'Estou a caminho' });
  expect((await chegou).texto).toBe('Estou a caminho');
  await new Promise((r) => setTimeout(r, 200));
  expect(ruiRecebeu).toBe(false);
});

test('"está a escrever" chega aos outros participantes', async () => {
  const boleia = await Boleia.findOne({ condutor: IDS.ana, estado: 'ativa' });
  const tokenDiogo = await tokenDe('diogo');
  await pedido(tokenDiogo).post(`/api/boleias/${boleia._id}/reservas`).send({});

  const socketAna = await ligarComo(await tokenDe('ana'));
  const socketDiogo = await ligarComo(tokenDiogo);
  await entrar(socketAna, String(boleia._id));
  await entrar(socketDiogo, String(boleia._id));

  const chegou = esperar(socketAna, 'a-escrever');
  socketDiogo.emit('a-escrever', String(boleia._id));
  expect(await chegou).toEqual({ boleia: String(boleia._id), nome: 'Diogo Silva' });
});
