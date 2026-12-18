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

module.exports = { notificar };
