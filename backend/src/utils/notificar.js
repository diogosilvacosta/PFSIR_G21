// Cria uma notificação e envia-a logo ao utilizador, se estiver com a app aberta
const Notificacao = require('../models/Notificacao');
const { paraUtilizador } = require('../realtime/socket');

const notificar = async (destinatario, { tipo, texto, link, boleia }) => {
  const notificacao = await Notificacao.create({ destinatario, tipo, texto: texto.slice(0, 300), link, boleia });
  paraUtilizador(destinatario, 'notificacao', notificacao);
  // Também avisa que a boleia mudou, para a página de detalhe se atualizar sozinha
  if (boleia && tipo !== 'mensagem') paraUtilizador(destinatario, 'boleia-atualizada', { boleia: String(boleia) });
  return notificacao;
};

// "Famalicão → ESTG (sáb. 19/12 às 07:30)" para usar nos textos das notificações
const formato = new Intl.DateTimeFormat('pt-PT', {
  weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Lisbon',
});
const descreverBoleia = (b) => {
  const p = Object.fromEntries(formato.formatToParts(new Date(b.dataHora)).map((x) => [x.type, x.value]));
  return `${b.origem.local} → ${b.destino.local} (${p.weekday} ${p.day}/${p.month} às ${p.hour}:${p.minute})`;
};

module.exports = { notificar, descreverBoleia };
