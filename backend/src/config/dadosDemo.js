// Boleias de demonstração sempre disponíveis (para quem testa a app online).
//
// Os dados de teste (seedData.js) criam boleias para "hoje" e "amanhã" no momento em que
// se correm. Semanas depois já passaram todas e a pesquisa fica vazia para quem vem testar.
// Com DADOS_DEMO=true no .env, o servidor confirma ao arrancar (e de 6 em 6 horas) que os
// condutores de teste têm boleias para os próximos dias e cria as que faltarem.
// Não apaga nada: reservas, mensagens e contas criadas por quem testa ficam como estão.
const Boleia = require('../models/Boleia');
const User = require('../models/User');
const { IDS } = require('./seedData');

const ESTG = { local: 'ESTG - Viana do Castelo', detalhe: 'Entrada principal' };

// [condutor, origem, detalhe, hora, minutos de viagem, preço, viatura, preferências]
const MODELOS = [
  [IDS.ana, 'Famalicão', 'Estação CP', '07:30', 55, 3.5, 'Renault Clio', ['Não fumador']],
  [IDS.rui, 'Barcelos', 'Central de camionagem', '07:50', 40, 2.5, 'Seat Ibiza', ['Música ok']],
  [IDS.ines, 'Braga', 'Rodoviária', '07:15', 65, 4, 'VW Polo', ['Não fumador', 'Sem animais']],
];

const DIAS = 3; // hoje (se ainda não passou a hora) e os próximos dias

const naHora = (base, hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
};

// Devolve quantas boleias criou
const garantirBoleiasDemo = async () => {
  // Só funciona se os condutores de teste existirem (npm run seed)
  const condutores = await User.countDocuments({ _id: { $in: MODELOS.map((m) => m[0]) } });
  if (condutores < MODELOS.length) return 0;

  const agora = new Date();
  let criadas = 0;
  for (let d = 0; d <= DIAS; d++) {
    const dia = new Date(agora);
    dia.setDate(dia.getDate() + d);
    for (const [condutor, origem, detalhe, hora, minutos, preco, viatura, preferencias] of MODELOS) {
      const partida = naHora(dia, hora);
      if (partida <= agora) continue;
      // Já existe (talvez cancelada ou alterada por quem testou)? Não mexe.
      if (await Boleia.exists({ condutor, dataHora: partida })) continue;
      const chegada = new Date(partida.getTime() + minutos * 60 * 1000);
      await Boleia.create({
        condutor,
        origem: { local: origem, detalhe, hora: partida },
        destino: { ...ESTG, hora: chegada },
        dataHora: partida,
        lugaresTotal: 3,
        preco,
        viatura,
        preferencias,
      });
      criadas += 1;
    }
  }
  return criadas;
};

const SEIS_HORAS = 6 * 60 * 60 * 1000;

const iniciarDadosDemo = () => {
  if (process.env.DADOS_DEMO !== 'true') return;
  const correr = () =>
    garantirBoleiasDemo()
      .then((n) => n && console.log(`Dados de demonstração: ${n} boleias novas criadas`))
      .catch((err) => console.error(`Dados de demonstração: ${err.message}`));
  correr();
  setInterval(correr, SEIS_HORAS).unref();
};

module.exports = { garantirBoleiasDemo, iniciarDadosDemo };
