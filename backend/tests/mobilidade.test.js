// Ecrã 07 - mapa de mobilidade: pesquisas anónimas e estatísticas da comunidade
const request = require('supertest');
const { app, ligar, desligar, reporDados, tokenDe, pedido } = require('./ajuda');
const Pesquisa = require('../src/models/Pesquisa');
const { nomeDoLocal } = require('../src/utils/locais');

beforeAll(ligar);
afterAll(desligar);
beforeEach(reporDados);

describe('Localidades', () => {
  test('reconhece escolas e cidades no texto livre, sem acentos nem maiúsculas', () => {
    expect(nomeDoLocal('ESTG - Viana do Castelo')).toBe('ESTG');
    expect(nomeDoLocal('famalicao – estação CP')).toBe('Famalicão');
    expect(nomeDoLocal('Centro de Viana')).toBe('Viana do Castelo');
    expect(nomeDoLocal('Lisboa')).toBe('Lisboa');
  });
});

describe('Pesquisas anónimas', () => {
  test('cada pesquisa com origem fica guardada sem dados do utilizador', async () => {
    await pedido(await tokenDe('diogo')).get('/api/boleias?origem=Caminha');
    await new Promise((r) => setTimeout(r, 100)); // a gravação não bloqueia a resposta
    const guardada = await Pesquisa.findOne({ origem: 'Caminha' }).sort({ createdAt: -1 }).lean();
    expect(guardada).toMatchObject({ origem: 'Caminha', resultados: 0 });
    expect(Object.keys(guardada)).not.toEqual(expect.arrayContaining(['user', 'utilizador', 'passageiro']));
  });

  test('pesquisa sem filtros não é guardada', async () => {
    const antes = await Pesquisa.countDocuments();
    await pedido(await tokenDe('diogo')).get('/api/boleias');
    await new Promise((r) => setTimeout(r, 100));
    expect(await Pesquisa.countDocuments()).toBe(antes);
  });
});

describe('GET /api/mobilidade', () => {
  test('precisa de sessão', async () => {
    expect((await request(app).get('/api/mobilidade')).status).toBe(401);
  });

  test('ordena os percursos pela procura e junta tudo o que vai para a ESTG', async () => {
    const res = await pedido(await tokenDe('ana')).get('/api/mobilidade');
    expect(res.status).toBe(200);
    expect(res.body.dias).toBe(30);
    expect(res.body.percursos[0]).toMatchObject({ origem: 'Barcelos', destino: 'ESTG' });
    const procuras = res.body.percursos.map((p) => p.procuraPorSemana);
    expect(procuras).toEqual([...procuras].sort((a, b) => b - a));
  });

  test('mostra onde falta oferta (mais pesquisas sem nenhuma boleia)', async () => {
    const res = await pedido(await tokenDe('ana')).get('/api/mobilidade');
    expect(res.body.falta).toEqual({ origem: 'Ponte de Lima', pesquisasSemBoleia: 18 });
  });

  test('traz as coordenadas das localidades usadas, incluindo a ESTG', async () => {
    const res = await pedido(await tokenDe('ana')).get('/api/mobilidade');
    const estg = res.body.locais.find((l) => l.nome === 'ESTG');
    expect(estg).toMatchObject({ escola: true, lat: expect.any(Number), lng: expect.any(Number) });
    expect(res.body.locais.map((l) => l.nome)).toEqual(expect.arrayContaining(['Barcelos', 'Braga', 'Famalicão']));
  });

  test('o período fica entre 7 e 90 dias', async () => {
    const p = pedido(await tokenDe('ana'));
    expect((await p.get('/api/mobilidade?dias=1')).body.dias).toBe(7);
    expect((await p.get('/api/mobilidade?dias=999')).body.dias).toBe(90);
  });
});
