// Ecrãs 02 e 03 - pesquisar boleias, ver o detalhe e reservar lugar
const { ligar, desligar, reporDados, tokenDe, pedido } = require('./ajuda');
const Boleia = require('../src/models/Boleia');

beforeAll(ligar);
afterAll(desligar);
beforeEach(reporDados);

// A boleia da Ana de amanhã (Famalicão → ESTG, 3 lugares)
const boleiaDaAna = () => Boleia.findOne({ 'origem.local': 'Famalicão', estado: 'ativa' });

describe('Pesquisa', () => {
  test('lista só boleias ativas, futuras e com lugares, por ordem de hora', async () => {
    const res = await pedido(await tokenDe('diogo')).get('/api/boleias');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(4);
    const horas = res.body.map((b) => new Date(b.dataHora).getTime());
    expect(horas).toEqual([...horas].sort((a, b) => a - b));
    res.body.forEach((b) => {
      expect(b.estado).toBe('ativa');
      expect(b.lugaresLivres).toBeGreaterThan(0);
      expect(b.condutor.email).toBeUndefined(); // dados privados do condutor não saem
    });
  });

  test('filtra por origem sem distinguir maiúsculas nem exigir a palavra toda', async () => {
    const res = await pedido(await tokenDe('diogo')).get('/api/boleias?origem=fama');
    expect(res.body).toHaveLength(1);
    expect(res.body[0].origem.local).toBe('Famalicão');
  });

  test('encontra a localidade escrita sem acentos', async () => {
    const p = pedido(await tokenDe('diogo'));
    for (const escrito of ['famalicao', 'FAMALICAO', 'Famalicão', 'famalicão']) {
      const res = await p.get(`/api/boleias?origem=${encodeURIComponent(escrito)}`);
      expect(res.status).toBe(200);
      expect(res.body.map((b) => b.origem.local)).toEqual(['Famalicão']);
    }
  });

  test('encontra a localidade gravada sem acentos quando se escreve com eles', async () => {
    const p = pedido(await tokenDe('diogo'));
    const boleia = await boleiaDaAna();
    boleia.origem.local = 'Valenca';
    await boleia.save();
    const res = await p.get(`/api/boleias?origem=${encodeURIComponent('Valença')}`);
    expect(res.body.map((b) => b.origem.local)).toEqual(['Valenca']);
  });

  test('caracteres especiais na pesquisa não rebentam a query', async () => {
    const res = await pedido(await tokenDe('diogo')).get('/api/boleias?origem=(%5B*');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('sugere as localidades das boleias ativas, por ordem alfabética e sem repetidos', async () => {
    const res = await pedido(await tokenDe('diogo')).get('/api/boleias/locais');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(expect.arrayContaining(['Famalicão', 'Barcelos', 'Braga', 'ESTG - Viana do Castelo']));
    expect(new Set(res.body).size).toBe(res.body.length);
    expect(res.body).toEqual([...res.body].sort((a, b) => a.localeCompare(b, 'pt')));
  });

  test('data inválida dá 400', async () => {
    const res = await pedido(await tokenDe('diogo')).get('/api/boleias?data=2026-13-45');
    expect(res.status).toBe(400);
  });

  test('detalhe com id mal formado dá 400 e id inexistente dá 404', async () => {
    const p = pedido(await tokenDe('diogo'));
    expect((await p.get('/api/boleias/abc')).status).toBe(400);
    expect((await p.get('/api/boleias/64b0000000000000000000ff')).status).toBe(404);
  });
});

describe('Reservas', () => {
  test('passageiro pede lugar, condutor aceita e os lugares descontam', async () => {
    const boleia = await boleiaDaAna();
    const diogo = pedido(await tokenDe('diogo'));
    const ana = pedido(await tokenDe('ana'));

    const reserva = await diogo.post(`/api/boleias/${boleia._id}/reservas`).send({ lugares: 2 });
    expect(reserva.status).toBe(201);
    expect(reserva.body.estado).toBe('pendente');

    const aceite = await ana.patch(`/api/reservas/${reserva.body._id}/aceitar`);
    expect(aceite.status).toBe(200);
    expect(aceite.body.lugaresLivres).toBe(1);

    const detalhe = await diogo.get(`/api/boleias/${boleia._id}`);
    expect(detalhe.body.minhaReserva.estado).toBe('aceite');
    expect(detalhe.body.passageiros.map((p) => p.nome)).toContain('Diogo Silva');
  });

  test('não deixa reservar duas vezes a mesma boleia', async () => {
    const boleia = await boleiaDaAna();
    const diogo = pedido(await tokenDe('diogo'));
    await diogo.post(`/api/boleias/${boleia._id}/reservas`).send({ lugares: 1 });
    const outra = await diogo.post(`/api/boleias/${boleia._id}/reservas`).send({ lugares: 1 });
    expect(outra.status).toBe(409);
  });

  test('o condutor não reserva a própria boleia', async () => {
    const boleia = await boleiaDaAna();
    const res = await pedido(await tokenDe('ana')).post(`/api/boleias/${boleia._id}/reservas`).send({});
    expect(res.status).toBe(400);
  });

  test('não deixa pedir mais lugares do que os livres nem números inválidos', async () => {
    const boleia = await boleiaDaAna();
    const diogo = pedido(await tokenDe('diogo'));
    expect((await diogo.post(`/api/boleias/${boleia._id}/reservas`).send({ lugares: 99 })).status).toBe(409);
    expect((await diogo.post(`/api/boleias/${boleia._id}/reservas`).send({ lugares: 0 })).status).toBe(400);
    expect((await diogo.post(`/api/boleias/${boleia._id}/reservas`).send({ lugares: 1.5 })).status).toBe(400);
  });

  test('só o condutor aceita ou rejeita', async () => {
    const boleia = await boleiaDaAna();
    const reserva = await pedido(await tokenDe('diogo')).post(`/api/boleias/${boleia._id}/reservas`).send({});
    const res = await pedido(await tokenDe('rui')).patch(`/api/reservas/${reserva.body._id}/aceitar`);
    expect(res.status).toBe(403);
  });

  test('cancelar uma reserva aceite devolve os lugares', async () => {
    const boleia = await boleiaDaAna();
    const diogo = pedido(await tokenDe('diogo'));
    const reserva = await diogo.post(`/api/boleias/${boleia._id}/reservas`).send({ lugares: 1 });
    await pedido(await tokenDe('ana')).patch(`/api/reservas/${reserva.body._id}/aceitar`);

    const cancelada = await diogo.patch(`/api/reservas/${reserva.body._id}/cancelar`);
    expect(cancelada.status).toBe(200);
    expect((await Boleia.findById(boleia._id)).lugaresLivres).toBe(3);
  });

  test('dois "aceitar" para o último lugar: só um ganha', async () => {
    const boleia = await boleiaDaAna();
    await Boleia.updateOne({ _id: boleia._id }, { lugaresLivres: 1 });
    const r1 = await pedido(await tokenDe('diogo')).post(`/api/boleias/${boleia._id}/reservas`).send({});
    const r2 = await pedido(await tokenDe('ines')).post(`/api/boleias/${boleia._id}/reservas`).send({});

    const ana = pedido(await tokenDe('ana'));
    const respostas = await Promise.all([
      ana.patch(`/api/reservas/${r1.body._id}/aceitar`),
      ana.patch(`/api/reservas/${r2.body._id}/aceitar`),
    ]);
    expect(respostas.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await Boleia.findById(boleia._id)).lugaresLivres).toBe(0);
  });

  test('não aceita passageiros numa boleia que já partiu', async () => {
    const boleia = await boleiaDaAna();
    const reserva = await pedido(await tokenDe('diogo')).post(`/api/boleias/${boleia._id}/reservas`).send({});
    await Boleia.updateOne({ _id: boleia._id }, { dataHora: new Date(Date.now() - 60000) });
    const res = await pedido(await tokenDe('ana')).patch(`/api/reservas/${reserva.body._id}/aceitar`);
    expect(res.status).toBe(400);
  });

  test('as minhas reservas mostram a boleia e o condutor', async () => {
    const boleia = await boleiaDaAna();
    const diogo = pedido(await tokenDe('diogo'));
    await diogo.post(`/api/boleias/${boleia._id}/reservas`).send({});
    const res = await diogo.get('/api/reservas/minhas');
    expect(res.status).toBe(200);
    expect(res.body[0].boleia.condutor.nome).toBe('Ana Martins');
  });
});
