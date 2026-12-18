// Comunicação em tempo real com Socket.IO (chat e notificações)
//
// - Cada ligação é autenticada com o mesmo token JWT da API (socket.handshake.auth.token).
// - Cada utilizador entra numa sala "user:<id>" (para as notificações) e, quando abre o chat
//   de uma boleia, numa sala "boleia:<id>" (para as mensagens dessa boleia).
// - Os controllers usam paraUtilizador() e paraBoleia() para enviar eventos. Se o Socket.IO
//   não estiver a correr (ex.: nos testes), estas funções simplesmente não fazem nada.
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const User = require('../models/User');
const { lerToken } = require('../utils/token');
const { eParticipante } = require('../utils/participantes');

let io = null;

const iniciarTempoReal = (servidorHttp) => {
  io = new Server(servidorHttp, { cors: { origin: process.env.CLIENT_URL || '*' } });

  // Só aceita ligações com um token válido de uma conta que existe
  io.use(async (socket, next) => {
    try {
      const id = lerToken(socket.handshake.auth?.token);
      const user = await User.findById(id).select('nome');
      if (!user) return next(new Error('A conta já não existe'));
      socket.data.user = { _id: String(user._id), nome: user.nome };
      next();
    } catch {
      next(new Error('Sessão inválida ou expirada'));
    }
  });

  io.on('connection', (socket) => {
    const { _id } = socket.data.user;
    socket.join(`user:${_id}`);

    // Abrir o chat de uma boleia: só entra na sala quem é participante
    socket.on('entrar-boleia', async (boleiaId, responder) => {
      const ok = mongoose.isValidObjectId(boleiaId) && (await eParticipante(boleiaId, _id).catch(() => false));
      if (ok) socket.join(`boleia:${boleiaId}`);
      if (typeof responder === 'function') responder({ ok });
    });

    socket.on('sair-boleia', (boleiaId) => socket.leave(`boleia:${boleiaId}`));

    // "Está a escrever…" para os outros participantes que têm o chat aberto
    socket.on('a-escrever', (boleiaId) => {
      if (socket.rooms.has(`boleia:${boleiaId}`)) {
        socket.to(`boleia:${boleiaId}`).emit('a-escrever', { boleia: boleiaId, nome: socket.data.user.nome });
      }
    });
  });

  return io;
};

const paraUtilizador = (userId, evento, dados) => {
  if (io) io.to(`user:${userId}`).emit(evento, dados);
};

const paraBoleia = (boleiaId, evento, dados) => {
  if (io) io.to(`boleia:${boleiaId}`).emit(evento, dados);
};

module.exports = { iniciarTempoReal, paraUtilizador, paraBoleia };
