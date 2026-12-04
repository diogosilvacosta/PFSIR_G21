# Backend

API RESTful da BoleIPVC (Node.js + Express + MongoDB).

## Como executar

```bash
cd backend
npm install
cp .env.example .env   # preencher a MONGO_URI
npm run dev
```

A API fica em `http://localhost:5000`.

## Estrutura

```
backend/
├── server.js       ← arranque do servidor
└── src/
    ├── app.js      ← Express, middleware e rotas
    └── config/     ← ligação ao MongoDB
```

O ficheiro `.env` não vai para o Git.
