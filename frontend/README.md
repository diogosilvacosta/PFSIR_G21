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
| `index.html` | 02 - Página principal | Pesquisa por origem, destino e dia (Hoje, Amanhã ou outra data) |
| `boleia.html?id=` | 03 - Reservar boleia | Detalhe, pedir lugar, cancelar; o condutor aceita ou rejeita os pedidos |
| `oferecer.html` | 04 - Oferecer boleia | Publicar, editar, cancelar e marcar como feita; lista das minhas boleias |
| `reservas.html` | - | As minhas reservas como passageiro |
| `perfil.html?id=` | 06 - Perfil e avaliações | Perfil, estatísticas, editar o meu perfil, avaliações recebidas e avaliar |

Os ecrãs 01 (registo e login) e 05 (chat) ainda não estão feitos.

## Estrutura

```
frontend/
├── css/style.css        ← estilos de todas as páginas
└── js/
    ├── api.js           ← pedidos à API, formatação de datas/preços e o topo
    ├── componentes.js   ← cartão de boleia e etiquetas de estado
    └── <página>.js      ← código de cada página
```

## Utilizador "autenticado" (temporário)

Enquanto não há login, escolhe-se no topo da página com que utilizador de teste se está a usar
a app (Diogo, Ana, Rui ou Inês). O id vai no cabeçalho `x-user-id` de cada pedido
(ver `js/api.js`). Quando o login existir, isto passa a ser o token JWT.
