// Autenticação com JWT: o frontend envia "Authorization: Bearer <token>"
// (o token é dado no registo e no login, ver authController.js)
const User = require('../models/User');
const { lerToken } = require('../utils/token');

const protect = async (req, res, next) => {
  const [tipo, token] = (req.header('authorization') || '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Precisas de iniciar sessão' });
  }

  let id;
  try {
    id = lerToken(token);
  } catch {
    return res.status(401).json({ error: 'Sessão inválida ou expirada, entra outra vez' });
  }

  try {
    // Confirma que a conta ainda existe (pode ter sido apagada depois de o token ser criado)
    const user = await User.findById(id).select('nome');
    if (!user) return res.status(401).json({ error: 'A conta já não existe' });
    req.user = { _id: user._id, nome: user.nome };
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { protect };
