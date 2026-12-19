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

## Testes

```bash
cd backend
npm test
```

76 testes automáticos (Jest + Supertest) a cobrir a API toda: registo e login, pesquisa, reservas
(incluindo dois "aceitar" ao mesmo tempo para o último lugar), oferecer e gerir boleias, perfil,
avaliações, chat, notificações, mapa de mobilidade, feedback e o Socket.IO. Cada ficheiro usa a sua própria base de dados em memória
com os dados de teste, por isso não precisam do `.env` nem tocam no Atlas.
Também correm sozinhos no GitHub em cada push e Pull Request (`.github/workflows/testes.yml`).

## Estrutura

```
backend/
├── server.js            ← arranque do servidor
├── requests.http        ← pedidos de teste (extensão REST Client do VS Code)
├── tests/               ← testes automáticos (npm test)
└── src/
    ├── app.js           ← Express, middleware, rotas e tratamento de erros
    ├── config/          ← ligação ao MongoDB e dados de teste
    ├── models/          ← User, Boleia, Reserva, Avaliacao
    ├── controllers/     ← lógica de cada rota
    ├── routes/          ← definição dos endpoints
    ├── middleware/      ← auth (valida o token JWT)
    ├── realtime/        ← Socket.IO (chat e notificações)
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

### Chat (ecrã 05)

Cada boleia tem uma conversa entre o condutor e os passageiros com pedido pendente ou aceite.

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/conversas` | As minhas conversas, com a última mensagem de cada |
| GET | `/api/boleias/:id/mensagens?antes=<data>` | Últimas 50 mensagens (ou as 50 antes dessa data) |
| POST | `/api/boleias/:id/mensagens` | Enviar (`{ "texto": "..." }`, até 1000 caracteres) |

### Notificações

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/notificacoes` | As 30 mais recentes e quantas estão por ler |
| PATCH | `/api/notificacoes/lidas` | Marcar todas como lidas |
| PATCH | `/api/notificacoes/:id/lida` | Marcar uma como lida |

São criadas sozinhas quando alguém pede lugar, quando o condutor aceita ou rejeita, quando
uma reserva ou boleia é cancelada, quando a boleia termina (para avaliar) e em cada mensagem.
Apagam-se ao fim de 30 dias.

### Mapa de mobilidade (ecrã 07)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/mobilidade?dias=30` | Percursos mais procurados (pesquisas + pedidos por semana), boleias e lugares oferecidos, coordenadas das localidades e a origem com mais pesquisas sem nenhuma boleia (7 a 90 dias) |

Cada pesquisa com origem ou destino é guardada **sem o utilizador** (modelo `Pesquisa`: origem, destino,
dia e número de resultados) e apaga-se ao fim de 90 dias. As localidades são reconhecidas no texto livre
das boleias (`src/utils/locais.js`), por isso "Famalicão – Estação CP" e "famalicao" contam como Famalicão.

### Feedback (questionário de teste)

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/feedback` | Resposta anónima (contexto, perfil, frequência, tarefas, facilidade 1-5, utilidade 1-5, recomendaria 0-10, comentários) |
| GET | `/api/feedback/resumo?contexto=` | Médias, NPS, % de tarefas concluídas e comentários |

## Tempo real (Socket.IO)

O Socket.IO corre no mesmo servidor e porta da API. O cliente liga-se com o mesmo token:

```js
const socket = io({ auth: { token } });
```

| Evento | Sentido | Para quê |
|---|---|---|
| `notificacao` | servidor → cliente | Notificação nova (vai para a sala `user:<id>`) |
| `boleia-atualizada` | servidor → cliente | Algo mudou numa boleia minha (a página recarrega os dados) |
| `entrar-boleia` / `sair-boleia` | cliente → servidor | Abrir/fechar o chat de uma boleia (só entra quem participa) |
| `mensagem` | servidor → cliente | Mensagem nova na boleia aberta |
| `a-escrever` | os dois | "Fulano está a escrever…" |
