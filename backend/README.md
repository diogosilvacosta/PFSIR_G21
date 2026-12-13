# Backend

API RESTful da BoleIPVC (Node.js + Express + MongoDB).

## Como executar

```bash
cd backend
npm install
cp .env.example .env   # no Windows: Copy-Item .env.example .env
npm run dev
```

A API fica em `http://localhost:5000`.

## Base de dados

- **Em memória (desenvolvimento):** no `.env`, `USE_MEMORY_DB=true` (ou `MONGO_URI` vazio).
  Não é preciso instalar nada: o servidor arranca um MongoDB em memória e cria logo
  dados de teste (4 utilizadores e 4 boleias). Os dados perdem-se quando o servidor pára.
  A primeira vez descarrega o MongoDB (~100 MB) e demora um pouco.
- **Atlas ou local:** `USE_MEMORY_DB=false` e o `MONGO_URI` preenchido. O código não muda.

Utilizadores de teste (ids fixos, para usar no `FAKE_USER_ID` ou no cabeçalho `x-user-id`):

| Nome | Id | Papel nos dados de teste |
|---|---|---|
| Diogo Silva | `64b000000000000000000001` | passageiro |
| Ana Martins | `64b000000000000000000002` | condutora |
| Rui Costa | `64b000000000000000000003` | condutor |
| Inês Ferreira | `64b000000000000000000004` | condutora |

## Estrutura

```
backend/
├── server.js            ← arranque do servidor
├── requests.http        ← pedidos de teste (extensão REST Client do VS Code)
└── src/
    ├── app.js           ← Express, middleware, rotas e tratamento de erros
    ├── config/          ← ligação ao MongoDB e dados de teste
    ├── models/          ← Boleia, Reserva (e User temporário)
    ├── controllers/     ← lógica de cada rota
    ├── routes/          ← definição dos endpoints
    ├── middleware/      ← fakeAuth (temporário, até haver login com JWT)
    └── utils/
```

O ficheiro `.env` não vai para o Git.

## Endpoints

Enquanto não há login, o utilizador "autenticado" vem do cabeçalho `x-user-id`
ou da variável `FAKE_USER_ID` do `.env` (ver `src/middleware/fakeAuth.js`).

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

Para testar os pedidos POST/PATCH, abre o `requests.http` no VS Code com a extensão
**REST Client** e carrega em "Send Request" em cada pedido, por ordem.
