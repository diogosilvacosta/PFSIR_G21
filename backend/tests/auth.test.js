// Ecrã 01 - registo, login e proteção das rotas com JWT
const request = require('supertest');
const { app, ligar, desligar, reporDados, tokenDe, pedido } = require('./ajuda');
const User = require('../src/models/User');

beforeAll(ligar);
afterAll(desligar);
beforeEach(reporDados);

describe('Registo', () => {
  const novo = { nome: 'Joana Teste', email: 'joana@estg.ipvc.pt', password: 'segura123' };

  test('cria a conta e devolve token e utilizador sem password', async () => {
    const res = await request(app).post('/api/auth/registo').send(novo);
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ nome: 'Joana Teste', email: 'joana@estg.ipvc.pt', tipo: 'estudante' });
    expect(res.body.user.password).toBeUndefined();
  });

  test('guarda a password com hash e não em texto', async () => {
    await request(app).post('/api/auth/registo').send(novo);
    const guardado = await User.findOne({ email: novo.email }).select('+password');
    expect(guardado.password).not.toBe(novo.password);
    expect(guardado.password).toMatch(/^\$2[ab]\$/);
  });

  test('só aceita emails do IPVC', async () => {
    const res = await request(app).post('/api/auth/registo').send({ ...novo, email: 'joana@gmail.com' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/IPVC/);
  });

  test('recusa password com menos de 8 caracteres', async () => {
    const res = await request(app).post('/api/auth/registo').send({ ...novo, password: '123' });
    expect(res.status).toBe(400);
  });

  test('recusa email repetido (sem distinguir maiúsculas)', async () => {
    const res = await request(app).post('/api/auth/registo').send({ ...novo, email: 'DIOGO@teste.ipvc.pt' });
    expect(res.status).toBe(409);
  });

  test('ignora campos que o utilizador não pode escolher', async () => {
    const res = await request(app)
      .post('/api/auth/registo')
      .send({ ...novo, avaliacaoMedia: 5, emailVerificado: true, boleiasDadas: 100 });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ avaliacaoMedia: 0, emailVerificado: false, boleiasDadas: 0 });
  });
});

describe('Login', () => {
  test('entra com email e password certos', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'ana@teste.ipvc.pt', password: 'boleipvc123' });
    expect(res.status).toBe(200);
    expect(res.body.user.nome).toBe('Ana Martins');
  });

  test('a mesma mensagem para password errada e email que não existe', async () => {
    const errada = await request(app).post('/api/auth/login').send({ email: 'ana@teste.ipvc.pt', password: 'errada123' });
    const naoExiste = await request(app).post('/api/auth/login').send({ email: 'ninguem@ipvc.pt', password: 'errada123' });
    expect(errada.status).toBe(401);
    expect(naoExiste.status).toBe(401);
    expect(errada.body.error).toBe(naoExiste.body.error);
  });

  test('conta antiga sem password dá 401 e não erro 500', async () => {
    await User.collection.updateOne({ email: 'rui@teste.ipvc.pt' }, { $unset: { password: '' } });
    const res = await request(app).post('/api/auth/login').send({ email: 'rui@teste.ipvc.pt', password: 'boleipvc123' });
    expect(res.status).toBe(401);
  });

  test('não aceita operadores do MongoDB no email (injeção)', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: 'boleipvc123' });
    expect(res.status).toBe(400);
  });
});

describe('Rotas protegidas', () => {
  test('sem token dá 401', async () => {
    const res = await request(app).get('/api/boleias');
    expect(res.status).toBe(401);
  });

  test('com token inválido dá 401', async () => {
    const res = await pedido('isto-nao-e-um-token').get('/api/boleias');
    expect(res.status).toBe(401);
  });

  test('com token de uma conta apagada dá 401', async () => {
    const token = await tokenDe('ines');
    await User.deleteOne({ email: 'ines@teste.ipvc.pt' });
    const res = await pedido(token).get('/api/boleias');
    expect(res.status).toBe(401);
  });

  test('/api/auth/eu devolve o utilizador do token', async () => {
    const res = await pedido(await tokenDe('rui')).get('/api/auth/eu');
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('rui@teste.ipvc.pt');
  });
});
