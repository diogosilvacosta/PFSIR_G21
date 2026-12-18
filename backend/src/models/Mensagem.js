// Modelo Mensagem: uma mensagem no chat de uma boleia (ecrã 05)
const mongoose = require('mongoose');

const mensagemSchema = new mongoose.Schema(
  {
    boleia: { type: mongoose.Schema.Types.ObjectId, ref: 'Boleia', required: true },
    autor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    texto: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

// Histórico de uma boleia por ordem de envio
mensagemSchema.index({ boleia: 1, createdAt: -1 });

module.exports = mongoose.model('Mensagem', mensagemSchema);
