// Modelo Notificacao: avisos para o utilizador (pedido novo, reserva aceite, mensagem, ...)
// Ficam guardados para quem não estava com a app aberta; quem está recebe-os logo por Socket.IO.
const mongoose = require('mongoose');

const notificacaoSchema = new mongoose.Schema(
  {
    destinatario: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tipo: {
      type: String,
      enum: ['pedido', 'aceite', 'rejeitada', 'cancelada', 'boleia-cancelada', 'concluida', 'mensagem', 'sobreposta'],
      required: true,
    },
    texto: { type: String, required: true, maxlength: 300 },
    link: { type: String }, // página da app a abrir, ex.: "boleia.html?id=..."
    boleia: { type: mongoose.Schema.Types.ObjectId, ref: 'Boleia' },
    lida: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificacaoSchema.index({ destinatario: 1, createdAt: -1 });

// Apaga sozinhas ao fim de 30 dias (índice TTL do MongoDB)
notificacaoSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

module.exports = mongoose.model('Notificacao', notificacaoSchema);
