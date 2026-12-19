# Frontend

Interface web da BoleIPVC, em HTML, CSS e JavaScript sem frameworks. Consome a API do `backend/`.

## Como abrir

O servidor Express do backend também serve esta pasta, por isso basta arrancar a API:

```bash
cd backend
npm run dev
```

e abrir `http://localhost:5000`.

## Páginas

| Página | Ecrã | O que faz |
|---|---|---|
| `login.html` / `registo.html` | 01 - Registo e login | Entrar e criar conta (só emails do IPVC) |
| `index.html` | 02 - Página principal | Pesquisa por origem, destino e dia (Hoje, Amanhã ou outra data) |
| `boleia.html?id=` | 03 - Reservar boleia | Detalhe, pedir lugar, cancelar; o condutor aceita ou rejeita os pedidos |
| `oferecer.html` | 04 - Oferecer boleia | Publicar, editar, cancelar e marcar como feita; lista das minhas boleias |
| `reservas.html` | - | As minhas reservas como passageiro |
| `chat.html?boleia=` | 05 - Chat | Uma conversa por boleia (condutor e passageiros), em tempo real |
| `mapa.html` | 07 - Mapa de mobilidade | Mapa (Leaflet + OpenStreetMap) com os percursos mais procurados e onde falta oferta |
| `feedback.html` | - | Questionário anónimo de teste e resultados agregados |
| `perfil.html?id=` | 06 - Perfil e avaliações | Perfil, estatísticas, editar o meu perfil, avaliações recebidas e avaliar |

Em todas as páginas da app há um sino de notificações no topo (pedidos, respostas, mensagens),
e as páginas da boleia, das reservas e das minhas boleias atualizam sozinhas (ver `js/tempo-real.js`).

## Estrutura

```
frontend/
├── css/style.css        ← estilos de todas as páginas
└── js/
    ├── api.js           ← pedidos à API, formatação de datas/preços e o topo
    ├── componentes.js   ← cartão de boleia e etiquetas de estado
    └── <página>.js      ← código de cada página
```

## Sessão

Depois do login, o token JWT e o nome do utilizador ficam no `localStorage` e o token vai no
cabeçalho `Authorization` de cada pedido (ver `js/api.js`). As páginas da app sem sessão
mandam para o `login.html` e, depois de entrar, volta-se à página onde se estava.
Se o token expirar, a API responde 401 e a app volta ao login.
