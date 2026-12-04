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

- [ ] API RESTful
- [ ] Base de dados MongoDB
- [ ] Backend em Node.js/Express
- [ ] Frontend
- [ ] Autenticação e gestão de utilizadores
- [ ] Comunicação em tempo real (WebSockets/Socket.IO)
- [ ] Deploy da aplicação
- [ ] Documentação no repositório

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

- **Frontend:** a definir
- **API:** a definir
