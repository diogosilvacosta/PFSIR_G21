// Modelo User: membro da comunidade IPVC (estudante, docente ou funcionário)
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Só emails do IPVC (ex.: aluno@ipvc.pt, nome@estg.ipvc.pt)
const EMAIL_IPVC = /^[^\s@]+@([a-z0-9-]+\.)*ipvc\.pt$/i;

const userSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_IPVC, 'Usa o teu email do IPVC (termina em ipvc.pt)'],
    },
    // Nunca vem nas consultas, a não ser que se peça com .select('+password')
    password: { type: String, required: true, minlength: 8, select: false },
    tipo: { type: String, enum: ['estudante', 'docente', 'funcionario'], default: 'estudante' },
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

// Guarda só o hash da password (nunca o texto), sempre que for criada ou alterada
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.passwordCorreta = function (password) {
  return bcrypt.compare(password, this.password);
};

// Ao converter para JSON (respostas da API) a password nunca sai, mesmo que tenha sido carregada
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
