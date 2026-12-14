// ⚠️ TEMPORÁRIO — autenticação falsa só para desenvolvimento.
//
// Enquanto o middleware de autenticação real (JWT) não está pronto, este
// ficheiro põe um utilizador em req.user para as rotas funcionarem.
// O id vem do cabeçalho "x-user-id" (para testar com vários utilizadores)
// ou, se não vier, da variável FAKE_USER_ID do .env.
//
// Quando a autenticação real existir, basta trocar nas rotas:
//   const { protect } = require('../middleware/fakeAuth');
// por:
//   const { protect } = require('../middleware/auth');
// O resto do código só usa req.user._id, por isso não muda.
const mongoose = require('mongoose');

const protect = (req, res, next) => {
  const id = req.header('x-user-id') || process.env.FAKE_USER_ID;
  if (!id || !mongoose.isValidObjectId(id)) {
    return res.status(401).json({ error: 'Não autenticado (falta x-user-id ou FAKE_USER_ID)' });
  }
  req.user = { _id: new mongoose.Types.ObjectId(id) };
  next();
};

module.exports = { protect };
