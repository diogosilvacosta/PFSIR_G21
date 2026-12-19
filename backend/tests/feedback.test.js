// Questionário de feedback (evidências das Fases 3 e 4)
const request = require('supertest');
const { app, ligar, desligar, reporDados, tokenDe, pedido } = require('./ajuda');
const Feedback = require('../src/models/Feedback');

beforeAll(ligar);
afterAll(desligar);
beforeEach(reporDados);

const resposta = (extra = {}) => ({
  contexto: 'teste-utilizadores',
  perfil: 'estudante',
  frequencia: 'diaria',
  tarefas: ['procurar', 'reservar', 'chat'],
  facilidade: 4,
  utilidade: 5,
  recomendaria: 9,
  gostou: 'O chat para combinar o ponto de encontro',
  ...extra,
});

test('precisa de sessão', async () => {
  expect((await request(app).post('/api/feedback').send(resposta())).status).toBe(401);
});

test('guarda a resposta sem dados de quem respondeu', async () => {
  const res = await pedido(await tokenDe('rui')).post('/api/feedback').send(resposta());
  expect(res.status).toBe(201);
  const guardada = await Feedback.findOne().lean();
  expect(guardada).toMatchObject({ perfil: 'estudante', facilidade: 4 });
  expect(Object.keys(guardada)).not.toEqual(expect.arrayContaining(['autor', 'user', 'email']));
});

test('recusa valores fora da escala e ignora tarefas desconhecidas', async () => {
  const p = pedido(await tokenDe('rui'));
  expect((await p.post('/api/feedback').send(resposta({ facilidade: 9 }))).status).toBe(400);
  expect((await p.post('/api/feedback').send(resposta({ recomendaria: 11 }))).status).toBe(400);
  expect((await p.post('/api/feedback').send(resposta({ contexto: 'outro' }))).status).toBe(400);

  await p.post('/api/feedback').send(resposta({ tarefas: ['procurar', 'hackear', 'procurar'] }));
  expect((await Feedback.findOne().lean()).tarefas).toEqual(['procurar']);
});

test('o resumo calcula médias, NPS e percentagem de tarefas concluídas', async () => {
  const p = pedido(await tokenDe('rui'));
  await p.post('/api/feedback').send(resposta({ recomendaria: 10, facilidade: 5 }));
  await p.post('/api/feedback').send(resposta({ recomendaria: 5, facilidade: 3, tarefas: ['procurar'], gostou: '' }));
  await p.post('/api/feedback').send(resposta({ contexto: 'avaliacao-pares', recomendaria: 8 }));

  const todos = (await p.get('/api/feedback/resumo')).body;
  expect(todos.respostas).toBe(3);
  expect(todos.porContexto).toEqual({ 'teste-utilizadores': 2, 'avaliacao-pares': 1 });

  const teste = (await p.get('/api/feedback/resumo?contexto=teste-utilizadores')).body;
  expect(teste).toMatchObject({ respostas: 2, facilidade: 4, nps: 0 });
  expect(teste.tarefasConcluidas).toMatchObject({ procurar: 100, reservar: 50, oferecer: 0 });
  expect(teste.gostou).toHaveLength(1);
});
