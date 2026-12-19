# Guia de teste - BoleIPVC

Guia para quem vai testar o protótipo (avaliação por pares e teste com utilizadores).
Demora cerca de **10 minutos** e não é preciso instalar nada.

## Onde e como entrar

- **App:** https://boleipvc.onrender.com
- O servidor é gratuito e adormece quando não está a ser usado: a primeira página pode demorar até 1 minuto a abrir.
- Funciona no computador e no telemóvel (no telemóvel a navegação fica em baixo).

Contas de teste (a password de todas é **`boleipvc123`**):

| Utilizador | Email | Papel nos dados de teste |
|---|---|---|
| Diogo Silva | `diogo@teste.ipvc.pt` | passageiro (e condutor de uma viagem já feita) |
| Ana Martins | `ana@teste.ipvc.pt` | condutora Famalicão → ESTG amanhã |
| Rui Costa | `rui@teste.ipvc.pt` | condutor Barcelos → ESTG hoje e amanhã |
| Inês Ferreira | `ines@teste.ipvc.pt` | condutora Braga → ESTG depois de amanhã |

Também podem criar uma conta nova em **Criar conta com email IPVC** (o email tem de terminar em `ipvc.pt`).

Para testar o tempo real (chat e notificações) usem **duas janelas**: uma normal e outra anónima,
cada uma com um utilizador diferente.

## Percurso de teste

Para cada tarefa, anotar se conseguiu sozinho, quanto tempo demorou e o que foi confuso.

### 1. Procurar uma boleia (como Diogo)
- Entrar como `diogo@teste.ipvc.pt`.
- Procurar boleias **de Famalicão** para **Amanhã**.
- Abrir a boleia da Ana e ver quem é a condutora, o percurso e quanto custa.

### 2. Pedir lugar e falar com a condutora (Diogo + Ana, duas janelas)
- Na janela anónima, entrar como `ana@teste.ipvc.pt`.
- Como Diogo, **pedir 1 lugar** na boleia da Ana. Na janela da Ana o **sino** acende-se logo.
- Como Diogo, carregar em **Mensagem ao condutor** e escrever uma mensagem.
  A mensagem aparece na hora no **chat** da Ana (e aparece "está a escrever…").

### 3. Aceitar o pedido (como Ana)
- Abrir a notificação do pedido e **aceitar**. Os lugares livres passam de 3 para 2
  e o Diogo recebe a notificação de que foi aceite.

### 4. Oferecer uma boleia (como Rui)
- Entrar como `rui@teste.ipvc.pt` e ir a **Oferecer**.
- Publicar uma boleia **Viana → Porto** para sexta às 18h, com 2 lugares a 5 €, "Não fumador".
- Confirmar que aparece na pesquisa e editar o preço para 4,50 €.

### 5. Ver o mapa de mobilidade (qualquer utilizador)
- Na página inicial, carregar em **Ver mapa**.
- Ver quais são os percursos mais procurados e de onde vêm mais pesquisas sem boleia.

### 6. Avaliar (como Diogo)
- No **Perfil**, em **Por avaliar**, dar estrelas e um comentário à Ana (viagem de ontem).

### 7. Dar feedback
- Na página inicial, carregar em **Dar feedback** (ou abrir `/feedback.html`) e responder ao
  questionário (2 minutos, anónimo). Os resultados agregados ficam em **Ver resultados**.

## Funcionalidades implementadas

| Ecrã | Funcionalidade |
|---|---|
| 01 Login e registo | Conta só com email do IPVC, password com hash (bcrypt), sessão com JWT |
| 02 Início e pesquisa | Pesquisa por origem, destino e dia (Hoje, Amanhã, outra data) |
| 03 Detalhe e reserva | Percurso, condutor verificado, pedir lugar, cancelar; o condutor aceita ou rejeita |
| 04 Oferecer boleia | Publicar, editar, cancelar e marcar como feita; lista das minhas boleias com pedidos pendentes |
| 05 Chat | Conversa por boleia entre condutor e passageiros, em tempo real (Socket.IO), "está a escrever…" |
| 06 Perfil e avaliações | Perfil, estatísticas, editar perfil, avaliar depois da viagem, média por papel |
| 07 Mapa de mobilidade | Percursos mais procurados, oferta existente e onde falta boleia (dados anónimos) |
| Notificações | Sino com pedidos, respostas, cancelamentos e mensagens, em tempo real |
| Feedback | Questionário anónimo e resultados agregados |

## Limitações conhecidas

- **Servidor gratuito:** adormece sem uso; o primeiro acesso pode demorar até 1 minuto.
- **Email não é confirmado:** basta o email terminar em `ipvc.pt`; não é enviado email de confirmação nem há recuperação de password.
- **Sem mapa interativo na oferta:** as localidades são texto livre; o mapa de mobilidade reconhece as localidades mais comuns do Minho, as restantes aparecem só na lista.
- **Sem pagamentos:** a contribuição é combinada entre condutor e passageiros.
- **Sem notificações fora da app:** só aparecem com a app aberta (não há email nem push no telemóvel).
- **Viagem recorrente** (prevista no protótipo) ainda não existe: cada boleia é criada à parte.
