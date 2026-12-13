// Dados de teste para os ecrãs 02 e 03 (utilizadores e boleias).
// Usado automaticamente pela base de dados em memória (ver db.js).
const User = require('../models/User');
const Boleia = require('../models/Boleia');
const Reserva = require('../models/Reserva');

// Ids fixos, para o FAKE_USER_ID do .env não mudar de cada vez que o servidor arranca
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
  await Promise.all([Boleia.deleteMany({}), Reserva.deleteMany({})]);
  await User.deleteMany({ email: /@teste\.ipvc\.pt$/ });

  await User.create([
    { _id: IDS.diogo, nome: 'Diogo Silva', email: 'diogo@teste.ipvc.pt', curso: 'Engenharia Informática', ano: 2, emailVerificado: true, avaliacaoMedia: 4.8, boleiasDadas: 15 },
    { _id: IDS.ana, nome: 'Ana Martins', email: 'ana@teste.ipvc.pt', curso: 'Enfermagem', ano: 2, emailVerificado: true, avaliacaoMedia: 4.9, boleiasDadas: 32 },
    { _id: IDS.rui, nome: 'Rui Costa', email: 'rui@teste.ipvc.pt', curso: 'Gestão', ano: 3, emailVerificado: true, avaliacaoMedia: 4.7, boleiasDadas: 18 },
    { _id: IDS.ines, nome: 'Inês Ferreira', email: 'ines@teste.ipvc.pt', curso: 'Design', ano: 1, emailVerificado: false, avaliacaoMedia: 4.5, boleiasDadas: 4 },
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

  console.log('Dados de teste criados. Ids para o FAKE_USER_ID ou cabeçalho x-user-id:');
  console.log(`  Diogo Silva    ${IDS.diogo}  (passageiro)`);
  console.log(`  Ana Martins    ${IDS.ana}  (condutora)`);
  console.log(`  Rui Costa      ${IDS.rui}  (condutor)`);
  console.log(`  Inês Ferreira  ${IDS.ines}  (condutora)`);
};

module.exports = { seedDados, IDS };
