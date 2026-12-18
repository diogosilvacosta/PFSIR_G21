// ⚠️ TEMPORÁRIO — modelo mínimo de utilizador só para os ecrãs 02 e 03 funcionarem.
//
// O modelo User "a sério" (com password, JWT, etc.) é da parte da autenticação.
// Quando esse estiver pronto, este ficheiro é substituído por ele. Para os ecrãs
// de pesquisa e reserva continuarem a funcionar, o modelo final deve ter pelo
// menos estes campos (ou avisem para eu ajustar os populate nos controllers):
//   nome, email, curso, ano, emailVerificado, avaliacaoMedia, boleiasDadas
// e, para o perfil e as avaliações (ecrã 06): bio, totalAvaliacoes
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    curso: { type: String, trim: true },
    ano: { type: Number, min: 1, max: 5 },
    emailVerificado: { type: Boolean, default: false },
    avaliacaoMedia: { type: Number, default: 0, min: 0, max: 5 },
    boleiasDadas: { type: Number, default: 0 },
    // Ecrã 06 - perfil e avaliações
    bio: { type: String, trim: true, maxlength: 280 },
    totalAvaliacoes: { type: Number, default: 0, min: 0 }, // nº de avaliações recebidas (a média é avaliacaoMedia)
  },
  { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
