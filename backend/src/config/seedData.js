// Dados de teste para os ecrãs 02 e 03 (utilizadores e boleias).
// Usado automaticamente pela base de dados em memória (ver db.js).
const User = require('../models/User');
const Boleia = require('../models/Boleia');
const Reserva = require('../models/Reserva');
const Avaliacao = require('../models/Avaliacao');
const Pesquisa = require('../models/Pesquisa');
const recalcularMedia = require('../utils/recalcularMedia');

// Ids fixos, para o FAKE_USER_ID do .env não mudar de cada vez que o servidor arranca
// Password de todos os utilizadores de teste (para entrar na app em login.html)
const PASSWORD_TESTE = 'boleipvc123';

const IDS = {
  diogo: '64b000000000000000000001',
  ana: '64b000000000000000000002',
  rui: '64b000000000000000000003',
  ines: '64b000000000000000000004',
};

// Devolve uma data daqui a `dias` dias, à hora hh:mm
const dia = (dias, hh, mm) => {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(hh, mm, 0, 0);
  return d;
};

const seedDados = async () => {
  // APAGA as boleias, reservas e utilizadores de teste antes de criar novos
  await Promise.all([Boleia.deleteMany({}), Reserva.deleteMany({}), Avaliacao.deleteMany({}), Pesquisa.deleteMany({})]);
  await User.deleteMany({ email: /@teste\.ipvc\.pt$/ });

  // User.create (e não insertMany) para o hook do modelo guardar o hash da password
  await User.create([
    { _id: IDS.diogo, password: PASSWORD_TESTE, nome: 'Diogo Silva', email: 'diogo@teste.ipvc.pt', curso: 'Engenharia Informática', ano: 2, emailVerificado: true, avaliacaoMedia: 4.8, boleiasDadas: 15, bio: 'Faço Braga → Viana quase todos os dias. Gosto de música no carro.' },
    { _id: IDS.ana, password: PASSWORD_TESTE, nome: 'Ana Martins', email: 'ana@teste.ipvc.pt', curso: 'Enfermagem', ano: 2, emailVerificado: true, avaliacaoMedia: 4.9, boleiasDadas: 32 },
    { _id: IDS.rui, password: PASSWORD_TESTE, nome: 'Rui Costa', email: 'rui@teste.ipvc.pt', curso: 'Gestão', ano: 3, emailVerificado: true, avaliacaoMedia: 4.7, boleiasDadas: 18 },
    { _id: IDS.ines, password: PASSWORD_TESTE, nome: 'Inês Ferreira', email: 'ines@teste.ipvc.pt', curso: 'Design', ano: 1, emailVerificado: false, avaliacaoMedia: 4.5, boleiasDadas: 4 },
  ]);

  // Uma boleia para hoje daqui a 2 horas (para o filtro "Hoje" ter sempre resultados)
  const hoje = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const hojeChegada = new Date(hoje.getTime() + 55 * 60 * 1000);
  const estg = (hora) => ({ local: 'ESTG - Viana do Castelo', detalhe: 'Entrada principal', hora });

  await Boleia.create([
    { condutor: IDS.rui, origem: { local: 'Barcelos', detalhe: 'Central de camionagem', hora: hoje }, destino: estg(hojeChegada), dataHora: hoje, lugaresTotal: 3, preco: 2.5, viatura: 'Seat Ibiza', preferencias: ['Música ok'] },
    { condutor: IDS.ana, origem: { local: 'Famalicão', detalhe: 'Estação CP', hora: dia(1, 7, 30) }, destino: estg(dia(1, 8, 25)), dataHora: dia(1, 7, 30), lugaresTotal: 3, preco: 3.5, viatura: 'Renault Clio', preferencias: ['Não fumador'] },
    { condutor: IDS.rui, origem: { local: 'Barcelos', detalhe: 'Central de camionagem', hora: dia(1, 7, 50) }, destino: estg(dia(1, 8, 30)), paragens: [{ local: 'Barroselas' }], dataHora: dia(1, 7, 50), lugaresTotal: 3, preco: 2.5, viatura: 'Seat Ibiza', preferencias: ['Música ok'] },
    { condutor: IDS.ines, origem: { local: 'Braga', detalhe: 'Rodoviária', hora: dia(2, 7, 15) }, destino: estg(dia(2, 8, 20)), dataHora: dia(2, 7, 15), lugaresTotal: 4, preco: 4, viatura: 'VW Polo', preferencias: ['Não fumador', 'Sem animais'] },
  ]);

  await seedViagensConcluidas();
  await seedPesquisas();

  console.log(`Dados de teste criados. Entra em login.html com a password "${PASSWORD_TESTE}":`);
  console.log('  diogo@teste.ipvc.pt   (passageiro)');
  console.log('  ana@teste.ipvc.pt     (condutora)');
  console.log('  rui@teste.ipvc.pt     (condutor)');
  console.log('  ines@teste.ipvc.pt    (condutora)');
};

// Ecrã 06 - viagens já feitas, com avaliações, para o perfil ter dados.
// No fim, a média de cada utilizador é calculada a partir das avaliações.
const seedViagensConcluidas = async () => {
  const estg = (hora) => ({ local: 'ESTG - Viana do Castelo', detalhe: 'Entrada principal', hora });

  const [anaOntem, diogoSemana, ruiSemana] = await Boleia.create([
    // Ana levou o Diogo e a Inês ontem. A Inês já avaliou, o Diogo ainda não (fica pendente)
    { condutor: IDS.ana, origem: { local: 'Famalicão', detalhe: 'Estação CP', hora: dia(-1, 7, 30) }, destino: estg(dia(-1, 8, 25)), dataHora: dia(-1, 7, 30), lugaresTotal: 3, lugaresLivres: 1, preco: 3.5, viatura: 'Renault Clio', estado: 'concluida' },
    // O Diogo levou o Rui e a Inês há 5 dias
    { condutor: IDS.diogo, origem: { local: 'Braga', detalhe: 'Rodoviária', hora: dia(-5, 7, 20) }, destino: estg(dia(-5, 8, 20)), dataHora: dia(-5, 7, 20), lugaresTotal: 4, lugaresLivres: 2, preco: 4, viatura: 'Peugeot 208', estado: 'concluida' },
    // O Rui levou a Ana há 6 dias
    { condutor: IDS.rui, origem: { local: 'Barcelos', detalhe: 'Central de camionagem', hora: dia(-6, 7, 50) }, destino: estg(dia(-6, 8, 30)), dataHora: dia(-6, 7, 50), lugaresTotal: 3, lugaresLivres: 2, preco: 2.5, viatura: 'Seat Ibiza', estado: 'concluida' },
  ]);

  await Reserva.create([
    { boleia: anaOntem._id, passageiro: IDS.diogo, estado: 'aceite' },
    { boleia: anaOntem._id, passageiro: IDS.ines, estado: 'aceite' },
    { boleia: diogoSemana._id, passageiro: IDS.rui, estado: 'aceite' },
    { boleia: diogoSemana._id, passageiro: IDS.ines, estado: 'aceite' },
    { boleia: ruiSemana._id, passageiro: IDS.ana, estado: 'aceite' },
  ]);

  await Avaliacao.create([
    { boleia: anaOntem._id, autor: IDS.ines, avaliado: IDS.ana, papel: 'condutor', estrelas: 5, comentario: 'Super pontual e conduz com calma.' },
    { boleia: anaOntem._id, autor: IDS.ana, avaliado: IDS.ines, papel: 'passageiro', estrelas: 4 },
    { boleia: diogoSemana._id, autor: IDS.rui, avaliado: IDS.diogo, papel: 'condutor', estrelas: 5, comentario: 'Boa conversa e carro impecável!' },
    { boleia: diogoSemana._id, autor: IDS.ines, avaliado: IDS.diogo, papel: 'condutor', estrelas: 4, comentario: 'Tudo certo, só se atrasou 5 minutos.' },
    { boleia: diogoSemana._id, autor: IDS.diogo, avaliado: IDS.rui, papel: 'passageiro', estrelas: 5, comentario: 'Pontual no ponto de encontro.' },
    { boleia: ruiSemana._id, autor: IDS.ana, avaliado: IDS.rui, papel: 'condutor', estrelas: 4 },
    { boleia: ruiSemana._id, autor: IDS.rui, avaliado: IDS.ana, papel: 'passageiro', estrelas: 5, comentario: 'Simpática, recomendo.' },
  ]);

  await Promise.all(Object.values(IDS).map((id) => recalcularMedia(id)));
};

// Ecrã 07 - pesquisas anónimas dos últimos 30 dias, para o mapa de mobilidade ter dados.
// [origem, total de pesquisas, quantas não encontraram nenhuma boleia]
const PESQUISAS_TESTE = [
  ['Barcelos', 60, 14],
  ['Famalicão', 50, 6],
  ['Braga', 40, 9],
  ['Ponte de Lima', 25, 18],
  ['Esposende', 15, 12],
  ['Caminha', 8, 5],
];

const seedPesquisas = async () => {
  const agora = Date.now();
  const docs = [];
  for (const [origem, total, semResultados] of PESQUISAS_TESTE) {
    for (let i = 0; i < total; i++) {
      // Espalhadas pelos últimos 30 dias (sempre a mesma distribuição, sem aleatório)
      const createdAt = new Date(agora - ((i * 7919) % (30 * 24 * 60)) * 60 * 1000);
      docs.push({ origem, destino: 'ESTG', resultados: i < semResultados ? 0 : 1 + (i % 3), createdAt });
    }
  }
  // Pela coleção diretamente, para o Mongoose não trocar o createdAt pela hora atual
  await Pesquisa.collection.insertMany(docs);
};

module.exports = { seedDados, IDS, PASSWORD_TESTE };
