# Guia de teste - BoleIPVC

Guia para quem vai testar o protótipo (avaliação por pares e utilizadores reais).
Demora cerca de 10 minutos.

## Antes de começar

1. Instalar o [Node.js](https://nodejs.org) 18 ou mais recente.
2. No terminal:

   ```bash
   cd backend
   npm install
   cp .env.example .env      # no Windows: Copy-Item .env.example .env
   ```

3. No ficheiro `backend/.env`, pôr `USE_MEMORY_DB=true`.
4. Arrancar com `npm run dev` e abrir `http://localhost:5000`.

A base de dados é criada em memória com dados de teste: 4 utilizadores, boleias para hoje e
para os próximos dias e algumas viagens já feitas com avaliações. Ao parar o servidor, tudo volta
ao início.

## Entrar e trocar de utilizador

Entra-se em `login.html` com um dos utilizadores de teste (a password de todos é `boleipvc123`).
Para trocar, carrega-se em **Sair** no canto superior direito e entra-se com outro.

| Utilizador | Email | Papel nos dados de teste |
|---|---|---|
| Diogo Silva | `diogo@teste.ipvc.pt` | passageiro (e condutor de uma viagem já feita) |
| Ana Martins | `ana@teste.ipvc.pt` | condutora Famalicão → ESTG amanhã |
| Rui Costa | `rui@teste.ipvc.pt` | condutor Barcelos → ESTG hoje e amanhã |
| Inês Ferreira | `ines@teste.ipvc.pt` | condutora Braga → ESTG depois de amanhã |

Também se pode criar uma conta nova em **Cria uma**, com um email que termine em `ipvc.pt`.

## Tarefas

Para cada tarefa, anotar se conseguiu, quanto tempo demorou e o que foi confuso.

### 1. Procurar uma boleia (como Diogo)
- Procurar boleias **de Famalicão** para **amanhã**.
- Abrir a boleia da Ana e ver quem é a condutora e quanto custa.

### 2. Pedir lugar (como Diogo)
- Na boleia da Ana, pedir **1 lugar**.
- Confirmar em **"As minhas reservas"** que o pedido está **pendente**.

### 3. Aceitar o pedido (como Ana)
- Mudar para a Ana. Em **"Oferecer"**, a boleia mostra **1 pedido**.
- Abrir a boleia e **aceitar** o pedido do Diogo. Os lugares livres passam de 3 para 2.

### 4. Oferecer uma boleia (como Rui)
- Mudar para o Rui. Em **"Oferecer"**, publicar uma boleia **Viana → Porto** para sexta às 18h,
  com 2 lugares a 5 €, "Não fumador".
- Confirmar que aparece na pesquisa.
- Editar a boleia e mudar o preço para 4,50 €.

### 5. Avaliar (como Diogo)
- Mudar para o Diogo e abrir o **"Perfil"**.
- Em **"Por avaliar"**, dar estrelas e um comentário à Ana (viagem de ontem).
- Abrir o perfil da Ana (clicar no nome) e ver a avaliação.

### 6. Editar o perfil (como qualquer utilizador)
- Mudar o curso e escrever uma frase em **"Sobre mim"**.

## Perguntas no fim

1. De 1 a 5, quão fácil foi encontrar uma boleia?
2. Confiarias num condutor só com a informação do perfil? O que falta?
3. Que parte foi mais confusa?
4. Usarias a BoleIPVC para ir para a escola? Porquê?

## O que ainda não está feito

- Registo e login com email do IPVC (ecrã 01)
- Chat entre condutor e passageiros em tempo real (ecrã 05)
