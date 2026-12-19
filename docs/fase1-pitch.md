# Fase 1 - Pitch inicial

## Problema

Muitos estudantes, docentes e funcionários do IPVC fazem todos os dias o mesmo percurso até às escolas
(Barcelos, Famalicão, Braga, Ponte de Lima, ...), quase sempre sozinhos no carro ou dependentes de
transportes públicos com poucos horários. Quem tem lugares livres não tem forma simples de os oferecer
e quem precisa de boleia não sabe a quem pedir.

## Solução

**BoleIPVC** - uma rede de boleias fechada à comunidade IPVC (só emails `ipvc.pt`), onde se pode:

- procurar e pedir lugar numa boleia para a escola;
- oferecer os lugares livres do carro;
- combinar o ponto de encontro num chat por boleia;
- avaliar condutores e passageiros depois da viagem;
- ver, num **mapa de mobilidade**, que percursos são mais procurados e onde falta oferta.

## Dimensão colaborativa

A app ganha valor com cada pessoa que participa: cada boleia oferecida aumenta a oferta, cada pedido e
pesquisa (guardados de forma anónima) mostra onde há procura. Esses dados agregados podem apoiar
propostas à escola e à autarquia (horários de transporte, parques, incentivos à partilha de carro).

## Stakeholders e utilizadores

| Grupo | Interesse |
|---|---|
| Estudantes deslocados do IPVC | Poupar nas viagens e ter alternativa aos transportes públicos |
| Docentes e funcionários | Partilhar custos e lugares no percurso diário |
| Associação de estudantes / núcleos | Divulgar a app e recolher feedback |
| Direção das escolas e autarquia | Dados agregados sobre mobilidade para decidir melhorias |

> Completar com os contactos feitos pelo grupo (quem, quando, o que disseram).

## Protótipo inicial

Protótipo no Figma com os ecrãs 01 a 07:
https://www.figma.com/proto/tRFKpOdjVj8YVPAh3VE6Gg/BoleIPVC-%E2%80%93-Prot%C3%B3tipo--SIR-

## Tecnologias previstas

Node.js + Express (API REST), MongoDB (Atlas), HTML/CSS/JavaScript no frontend, Socket.IO para o chat
e as notificações em tempo real, JWT para a autenticação e deploy no Render.

## Feedback recebido no pitch

> Registar aqui as observações do docente e da turma e o que foi alterado por causa delas.
