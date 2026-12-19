# PFSIR_G21 — BoleIPVC

Projeto Final de **Sistemas de Informação em Rede (SIR)** · ESTG-IPVC · 2026/27 · **Grupo 21**

**BoleIPVC** é uma rede de boleias da comunidade IPVC: estudantes, docentes e funcionários
que fazem o mesmo percurso até ao campus podem oferecer e pedir lugares no carro.

## Elementos do grupo

| Nome |
|---|
| Diogo Costa |
| Miguel Cunha |
| João Oliveira |

## Estrutura do repositório

```
PFSIR_G21/
├── backend/    ← API RESTful (Node.js + Express + MongoDB)
├── frontend/   ← Interface web
├── docs/       ← Pitch, protótipos, evidências e feedback dos utilizadores
└── README.md
```

## Requisitos técnicos (enunciado)

- [x] API RESTful
- [x] Base de dados MongoDB (Atlas, projeto BoleIPVC; em memória para desenvolvimento)
- [x] Backend em Node.js/Express
- [x] Frontend (HTML, CSS e JS, servido pelo Express)
- [x] Autenticação e gestão de utilizadores (registo e login com JWT, passwords com bcrypt)
- [x] Comunicação em tempo real (Socket.IO: chat e notificações)
- [x] Deploy da aplicação (Render + MongoDB Atlas)
- [x] Testes automáticos da API (`npm test`, 76 testes, correm no GitHub Actions)
- [x] Documentação no repositório (READMEs, `backend/requests.http`, `docs/guia-teste.md`)

## Como correr

```bash
cd backend
npm install
cp .env.example .env   # no Windows: Copy-Item .env.example .env
# no .env, USE_MEMORY_DB=true para usar dados de teste sem instalar o MongoDB
npm run dev
```

Abrir `http://localhost:5000`. O guia para testar (com a versão online) está em [`docs/guia-teste.md`](docs/guia-teste.md)
e a documentação de cada fase em [`docs/`](docs/README.md).

## Ecrãs

| # | Ecrã | Responsável | Estado |
|---|---|---|---|
| 01 | Registo e login | Miguel Cunha | feito |
| 02 | Página principal (pesquisa) | João Oliveira | feito |
| 03 | Reservar boleia | João Oliveira | feito |
| 04 | Oferecer boleia | Diogo Costa | feito |
| 05 | Chat | Miguel Cunha | feito |
| 06 | Perfil e avaliações | Diogo Costa | feito |
| 07 | Mapa de mobilidade (colaborativo) | Diogo Costa | feito |

## Fases do projeto

| Fase | Foco | Entrega |
|---|---|---|
| 1 | Pitch inicial | Ideia, problema, stakeholders e protótipo inicial |
| 2 | Desenvolvimento | Implementação incremental das funcionalidades |
| 3 | Protótipo funcional | Aplicação utilizável, guia de teste e avaliação por pares |
| 4 | Validação e pitch final | Teste com utilizadores reais, evidências e versão final |

## Como trabalhamos com Git

- O `main` tem sempre uma versão que funciona.
- Cada funcionalidade é feita num branch próprio (`feature/nome`, `fix/nome`, `docs/nome`).
- A integração no `main` é feita por **Pull Request**, revisto por outro elemento do grupo.
- Mensagens de commit no formato `tipo(área): descrição`, por exemplo
  `feat(backend): criar endpoint de boleias` ou `fix(frontend): corrigir filtro de datas`.

## Deploy

A app está online em **https://boleipvc.onrender.com** (frontend, API em `/api` e Socket.IO no mesmo endereço).

- **Alojamento:** Render, plano gratuito, configurado no [`render.yaml`](render.yaml). No plano gratuito o servidor
  adormece sem uso e o primeiro pedido pode demorar ~50 segundos.
- **Base de dados:** MongoDB Atlas (cluster gratuito `BoleIPVC`).
- **Segredos:** o `MONGO_URI` está só no painel do Render e o `JWT_SECRET` é gerado pelo Render; nenhum vai para o Git.
- **Utilizadores de teste:** `diogo@teste.ipvc.pt`, `ana@teste.ipvc.pt`, `rui@teste.ipvc.pt`, `ines@teste.ipvc.pt` (password `boleipvc123`).
- **Atualizar:** depois de juntar no `main`, no painel do Render carregar em *Manual Deploy → Deploy latest commit*.
