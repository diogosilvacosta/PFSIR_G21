# Backend

API RESTful da BoleIPVC (Node.js + Express + MongoDB).

## Como executar

```bash
cd backend
npm install
cp .env.example .env   # no Windows: Copy-Item .env.example .env
npm run dev
```

A app fica em `http://localhost:5000` (o Express serve o `frontend/`) e a API em `http://localhost:5000/api`.

## Base de dados

- **Em memória (desenvolvimento):** no `.env`, `USE_MEMORY_DB=true` (ou `MONGO_URI` vazio).
  Não é preciso instalar nada: o servidor arranca um MongoDB em memória e cria logo
  dados de teste (4 utilizadores, 4 boleias futuras e 3 já concluídas com avaliações). Os dados perdem-se quando o servidor pára.
  A primeira vez descarrega o MongoDB (~100 MB) e demora um pouco.
- **Atlas (projeto BoleIPVC):** `USE_MEMORY_DB=false` e o `MONGO_URI` preenchido (pede a connection string ao Diogo, não vai para o Git). O código não muda.
  - Para pôr os dados de teste no Atlas: `npm run seed -- --confirmar` (apaga as boleias, reservas e avaliações que lá estiverem).
  - O Atlas só aceita ligações de IPs autorizados: se der erro de ligação, adiciona o teu IP em **Network Access**.

Utilizadores de teste (a password de todos é `boleipvc123`):

| Nome | Email | Papel nos dados de teste |
|---|---|---|
| Diogo Silva | `diogo@teste.ipvc.pt` | passageiro |
| Ana Martins | `ana@teste.ipvc.pt` | condutora |
| Rui Costa | `rui@teste.ipvc.pt` | condutor |
| Inês Ferreira | `ines@teste.ipvc.pt` | condutora |

## Estrutura

```
backend/
├── server.js            ← arranque do servidor
├── requests.http        ← pedidos de teste (extensão REST Client do VS Code)
└── src/
    ├── app.js           ← Express, middleware, rotas e tratamento de erros
    ├── config/          ← ligação ao MongoDB e dados de teste
    ├── models/          ← User, Boleia, Reserva, Avaliacao
    ├── controllers/     ← lógica de cada rota
    ├── routes/          ← definição dos endpoints
    ├── middleware/      ← auth (valida o token JWT)
    └── utils/           ← asyncHandler, recalcularMedia, token (JWT)
```

O ficheiro `.env` não vai para o Git.

## Endpoints

### Autenticação (ecrã 01)

Todas as rotas, menos registo e login, precisam do cabeçalho `Authorization: Bearer <token>`.
O token é dado no registo e no login e dura 7 dias (`JWT_EXPIRES_IN`). As passwords são guardadas
com hash (bcrypt) e só se aceitam emails do IPVC (`...@ipvc.pt` ou `...@escola.ipvc.pt`).

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/registo` | Criar conta (`nome`, `email`, `password` com 8+ caracteres, `tipo`, `curso`, `ano`). Devolve `{ token, user }` |
| POST | `/api/auth/login` | Entrar (`email`, `password`). Devolve `{ token, user }` |
| GET | `/api/auth/eu` | O utilizador do token |

### Pesquisar e reservar (ecrãs 02 e 03)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/boleias?origem=&destino=&data=AAAA-MM-DD` | Boleias ativas, futuras e com lugares livres (filtros opcionais) |
| GET | `/api/boleias/:id` | Detalhe, passageiros aceites e a reserva do utilizador atual |
| POST | `/api/boleias/:id/reservas` | Pedir lugar (`{ "lugares": 1 }`), fica `pendente` |
| GET | `/api/boleias/:id/reservas` | Pedidos de reserva da boleia (só o condutor) |
| GET | `/api/reservas/minhas` | Reservas do utilizador atual |
| PATCH | `/api/reservas/:id/aceitar` | Condutor aceita: desconta os lugares livres |
| PATCH | `/api/reservas/:id/rejeitar` | Condutor rejeita |
| PATCH | `/api/reservas/:id/cancelar` | Passageiro cancela: se estava aceite, os lugares voltam |

### Oferecer boleia (ecrã 04)

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/boleias` | Oferecer boleia (origem, destino, paragens, dataHora, lugaresTotal, preco, viatura, preferencias) |
| GET | `/api/boleias/minhas?estado=ativa` | Boleias que ofereci, com o nº de pedidos pendentes |
| PATCH | `/api/boleias/:id` | Editar (só o condutor e só ativas). Mudar os lugares não tira lugar a quem já foi aceite |
| PATCH | `/api/boleias/:id/cancelar` | Cancelar: as reservas pendentes e aceites ficam canceladas |
| PATCH | `/api/boleias/:id/concluir` | Marcar como feita (depois da hora de partida): abre as avaliações |

### Perfil e avaliações (ecrã 06)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/users/eu` | O meu perfil: dados, médias como condutor/passageiro, distribuição de estrelas e últimas avaliações |
| PATCH | `/api/users/eu` | Editar `nome`, `curso`, `ano`, `bio` |
| GET | `/api/users/:id` | Perfil público de outro utilizador (sem email) |
| GET | `/api/users/:id/avaliacoes?papel=&pagina=` | Avaliações recebidas, 10 por página |
| GET | `/api/avaliacoes/pendentes` | Pessoas que ainda posso avaliar (boleias concluídas) |
| POST | `/api/boleias/:id/avaliacoes` | Avaliar (`{ "avaliado": "<id>", "estrelas": 1-5, "comentario": "..." }`). O condutor avalia os passageiros e os passageiros avaliam o condutor, uma vez por boleia |

A média (`avaliacaoMedia`) e o total (`totalAvaliacoes`) de cada utilizador são recalculados
a partir das avaliações sempre que alguém é avaliado.

Para testar os pedidos POST/PATCH, abre o `requests.http` no VS Code com a extensão
**REST Client** e carrega em "Send Request" em cada pedido, por ordem.
