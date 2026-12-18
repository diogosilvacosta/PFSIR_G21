// Ecrã 06 - perfil, estatísticas e avaliações
const { ligar, desligar, reporDados, tokenDe, pedido, IDS } = require('./ajuda');
const Boleia = require('../src/models/Boleia');

beforeAll(ligar);
afterAll(desligar);
beforeEach(reporDados);

// A viagem de ontem: a Ana levou o Diogo e a Inês (o Diogo ainda não avaliou)
const viagemDeOntem = () => Boleia.findOne({ condutor: IDS.ana, estado: 'concluida' });

describe('Perfil', () => {
  test('o meu perfil tem email e estatísticas', async () => {
    const res = await pedido(await tokenDe('diogo')).get('/api/users/eu');
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('diogo@teste.ipvc.pt');
    expect(res.body.estatisticas.comoCondutor).toEqual({ media: 4.5, total: 2 });
    expect(res.body.password).toBeUndefined();
  });

  test('o perfil de outra pessoa não mostra o email', async () => {
    const res = await pedido(await tokenDe('diogo')).get(`/api/users/${IDS.ana}`);
    expect(res.status).toBe(200);
    expect(res.body.nome).toBe('Ana Martins');
    expect(res.body.email).toBeUndefined();
  });

  test('editar só muda os campos permitidos', async () => {
    const res = await pedido(await tokenDe('diogo'))
      .patch('/api/users/eu')
      .send({ bio: 'Nova bio', avaliacaoMedia: 5, email: 'outro@ipvc.pt' });
    expect(res.status).toBe(200);
    expect(res.body.bio).toBe('Nova bio');
    expect(res.body.email).toBe('diogo@teste.ipvc.pt');
    expect(res.body.avaliacaoMedia).not.toBe(5);
  });

  test('avaliações recebidas vêm por páginas', async () => {
    const res = await pedido(await tokenDe('diogo')).get(`/api/users/${IDS.diogo}/avaliacoes?pagina=abc`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ pagina: 1, total: 2 });
  });
});

describe('Avaliações', () => {
  test('o passageiro vê a avaliação pendente e avalia o condutor; a média atualiza', async () => {
    const diogo = pedido(await tokenDe('diogo'));
    const pendentes = await diogo.get('/api/avaliacoes/pendentes');
    expect(pendentes.body.some((p) => p.avaliado.nome === 'Ana Martins')).toBe(true);

    const viagem = await viagemDeOntem();
    const res = await diogo.post(`/api/boleias/${viagem._id}/avaliacoes`).send({ avaliado: IDS.ana, estrelas: 3 });
    expect(res.status).toBe(201);

    const ana = await diogo.get(`/api/users/${IDS.ana}`);
    expect(ana.body.estatisticas.comoCondutor.total).toBe(2);
    expect((await diogo.get('/api/avaliacoes/pendentes')).body.some((p) => p.avaliado.nome === 'Ana Martins')).toBe(false);
  });

  test('não deixa avaliar duas vezes', async () => {
    const viagem = await viagemDeOntem();
    const diogo = pedido(await tokenDe('diogo'));
    await diogo.post(`/api/boleias/${viagem._id}/avaliacoes`).send({ avaliado: IDS.ana, estrelas: 5 });
    const outra = await diogo.post(`/api/boleias/${viagem._id}/avaliacoes`).send({ avaliado: IDS.ana, estrelas: 1 });
    expect(outra.status).toBe(409);
  });

  test('passageiros não se avaliam entre si e ninguém se avalia a si próprio', async () => {
    const viagem = await viagemDeOntem();
    const diogo = pedido(await tokenDe('diogo'));
    expect((await diogo.post(`/api/boleias/${viagem._id}/avaliacoes`).send({ avaliado: IDS.ines, estrelas: 5 })).status).toBe(400);
    expect((await diogo.post(`/api/boleias/${viagem._id}/avaliacoes`).send({ avaliado: IDS.diogo, estrelas: 5 })).status).toBe(400);
  });

  test('quem não fez a viagem não avalia', async () => {
    const viagem = await viagemDeOntem();
    const res = await pedido(await tokenDe('rui')).post(`/api/boleias/${viagem._id}/avaliacoes`).send({ avaliado: IDS.ana, estrelas: 5 });
    expect(res.status).toBe(403);
  });

  test('estrelas têm de ser de 1 a 5', async () => {
    const viagem = await viagemDeOntem();
    const res = await pedido(await tokenDe('diogo')).post(`/api/boleias/${viagem._id}/avaliacoes`).send({ avaliado: IDS.ana, estrelas: 6 });
    expect(res.status).toBe(400);
  });

  test('não se avalia uma boleia que ainda não terminou', async () => {
    const futura = await Boleia.findOne({ condutor: IDS.ana, estado: 'ativa' });
    const res = await pedido(await tokenDe('diogo')).post(`/api/boleias/${futura._id}/avaliacoes`).send({ avaliado: IDS.ana, estrelas: 5 });
    expect(res.status).toBe(400);
  });
});
