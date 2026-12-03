# Barraca do Sol — Plano do app de pedidos

> **Atualização (03/12/2026):** decidimos não usar o Lovable. O app foi desenvolvido direto em Node.js + HTML/CSS/JS, com API HTTP real em vez da simulada. Veja o [README.md](README.md). Este plano fica como registro do planejamento original.

## Visão geral
O plano é construir o app em 9 fases curtas, um prompt por fase, testando entre uma e outra. Assim o histórico de prompts mostra raciocínio e iteração, que pesam tanto quanto o app funcionando.

**O problema em uma frase:** a barraca não tem falta de demanda, tem falta de organização — o cliente precisa pedir sem esperar o garçom, e a barraca precisa ver e ordenar os pedidos.

## Decisões de produto (tome antes de abrir o Lovable)

| Decisão | Escolha | Por quê |
|---|---|---|
| Identificação do cliente | Número do guarda-sol (obrigatório) + nome ou referência (opcional, ex: "Ana, chapéu amarelo") | Sem cadastro, um campo só. O nome ajuda o garçom quando há duas pessoas no mesmo guarda-sol |
| Chave do pedido | Número sequencial (101, 102, 103…) gerado pela camada de dados | Fácil de falar em voz alta; nunca repete, mesmo com pedidos no mesmo segundo |
| Fluxo do cliente | Escolher itens → "Ver pedido" → guarda-sol → "Enviar" | No máximo 3 toques depois de escolher os itens |
| Dados | Em memória, com 3 pedidos de exemplo carregados ao iniciar | É o que o enunciado pede; a limitação vira argumento na justificativa |
| API | Camada de API simulada que devolve status code (200/404) e JSON, com a rota /api/pedido/:numero | O Lovable gera um app de navegador; sem backend, a API precisa ser simulada (ver Arquitetura) |
| Visual | Alto contraste, fonte de 18px, botões de 48px, sem imagens pesadas | Sol nos olhos, mãos molhadas, 4G fraco |

## Cada tela em uma linha

| Tela | Rota | Quem usa | O que faz |
|---|---|---|---|
| Cardápio | `/` | Cliente | Mostra os itens por categoria e monta o pedido com botões + e − |
| Fechar pedido | gaveta sobre o cardápio | Cliente | Resume o pedido, pede o guarda-sol, valida e envia |
| Acompanhamento | `/pedido/:numero` | Cliente | Confirma o número do pedido e mostra o status, consumindo a API |
| Painel da barraca | `/barraca` | Garçom / balcão | Lista os pedidos por ordem de chegada e avança o status com 1 toque |
| Teste da API | `/teste-api` | Avaliador | Consulta a API e mostra o JSON e o status code |
| Rota da API | `/api/pedido/:numero` | Avaliador / outras telas | Devolve o pedido em JSON, ou erro 404 |

## Arquitetura
Todas as telas leem e escrevem em um único "store" de pedidos em memória; a tela do cliente e a tela de teste consultam esse store só através da camada de API. É essa conexão única que garante que o pedido feito no cardápio aparece no painel.

### Modelo do pedido
```
Pedido {
  numero: inteiro sequencial (101, 102, ...)
  itens: [{ id, nome, quantidade, precoUnitario }]
  total: número (R$)
  localizacao: texto, ex: "Guarda-sol 15"
  nomeCliente: texto opcional
  status: "recebido" | "em preparo" | "pronto" | "entregue" | "cancelado"
  criadoEm: data/hora ISO
  atualizadoEm: data/hora ISO
}
```
Fluxo de status: recebido → em preparo → pronto → entregue. O cancelamento só é possível a partir de "recebido" ou "em preparo".

### Cardápio sugerido (11 itens, 3 categorias)

| Categoria | Item | Descrição curta | Preço |
|---|---|---|---|
| Bebidas | Água de coco | Coco gelado, servido na fruta | R$ 10,00 |
| Bebidas | Água mineral | Garrafa 500 ml, sem gás | R$ 5,00 |
| Bebidas | Refrigerante lata | Coca, Guaraná ou Sprite | R$ 7,00 |
| Bebidas | Cerveja long neck | Bem gelada | R$ 12,00 |
| Bebidas | Caipirinha | Limão, cachaça e gelo | R$ 22,00 |
| Petiscos | Queijo coalho | Espeto na brasa com orégano | R$ 15,00 |
| Petiscos | Pastel de camarão | Unidade, massa crocante | R$ 14,00 |
| Petiscos | Batata frita | Porção para 2 pessoas | R$ 30,00 |
| Petiscos | Isca de peixe | Porção com limão e molho | R$ 45,00 |
| Refeições | Peixe frito com arroz | Prato individual com salada | R$ 48,00 |
| Refeições | Moqueca de camarão | Prato individual com arroz | R$ 62,00 |

### Pedidos de exemplo (carregados ao iniciar)
Os horários são relativos ao momento em que o app abre, para parecerem recentes em qualquer dia de avaliação.

| Número | Status | Local | Itens | Criado há |
|---|---|---|---|---|
| 101 | entregue | Guarda-sol 7 (Carla) | 2 Água de coco, 1 Isca de peixe | 40 min |
| 102 | em preparo | Guarda-sol 15 (João) | 1 Batata frita, 2 Cerveja long neck | 15 min |
| 103 | recebido | Guarda-sol 22 | 3 Água mineral, 1 Pastel de camarão | 3 min |

### Como a API funciona no Lovable
O Lovable gera um app que roda no navegador (React). Sem backend, não existe um servidor para responder `GET /api/pedido/:numero` de verdade. A solução é uma camada de API simulada: uma função `getPedido(numero)` que se comporta como HTTP e devolve um status code e um JSON. A rota `/api/pedido/:numero` existe como página que exibe esse JSON, e o acompanhamento do cliente e a tela de teste usam a mesma função.

Resposta para pedido existente (status 200):
```json
{
  "numero": 102,
  "itens": [
    { "nome": "Batata frita", "quantidade": 1, "precoUnitario": 30 },
    { "nome": "Cerveja long neck", "quantidade": 2, "precoUnitario": 12 }
  ],
  "total": 54,
  "localizacao": "Guarda-sol 15",
  "status": "em preparo",
  "horario": "2026-12-06T14:32:00-03:00",
  "atualizadoEm": "2026-12-06T14:40:00-03:00"
}
```
Resposta para pedido inexistente (status 404):
```json
{ "erro": "Pedido não encontrado", "numero": 999 }
```

Dois cuidados com dados em memória:
- **Recarregar a página zera tudo.** Abrir uma URL digitando na barra do navegador também recarrega. Por isso a navegação entre telas tem de ser interna (menu do app), e não por links que recarregam a página.
- **A memória é de um navegador só.** Um pedido feito no celular não aparece no painel aberto no notebook. Para demonstrar, use cliente e painel no mesmo navegador. A Fase 8 traz duas formas de melhorar isso.

## Como registrar o histórico de prompts
Copie cada prompt para o log ([HISTORICO-DE-PROMPTS.md](HISTORICO-DE-PROMPTS.md)) no momento em que enviar, exatamente como escreveu — inclusive os que falharam e as correções. O enunciado proíbe editar ou filtrar depois.

Dicas:
- Os prompts da próxima seção são uma base. Reescreva com suas palavras e acrescente o que você observar nos testes — é isso que mostra seu raciocínio.
- A coluna "Decisão seguinte" é o que transforma uma lista de prompts em evidência de pensamento crítico. Preencha mesmo quando der certo.
- Se quiser, abra o histórico com uma linha dizendo que o planejamento foi feito com apoio de IA. Isso conta como processo, não como atalho.
- O próprio chat do Lovable guarda as mensagens; use-o como cópia de segurança, não como única fonte.

## Sequência de prompts
As fases 1 a 5 entregam tudo o que é obrigatório; as fases 6 a 9 levam ao nível "Supera". Envie um prompt por vez e só avance depois de passar no teste da fase.

### Fase 1 — Base e cardápio
**Objetivo:** ter o cardápio bonito e legível no celular, ainda sem envio.

```text
Vou construir um protótipo de sistema de pedidos digitais para uma barraca de praia. O app tem dois lados: o cliente na areia pede pelo celular, e a barraca gerencia os pedidos num painel. Nesta primeira etapa quero só a base visual e o cardápio.

O contexto de uso deve guiar o design: o cliente está sob sol forte, talvez com as mãos molhadas e com 4G fraco. Por isso:
- Mobile-first (telas de 360 a 430px de largura), fonte base de 18px, títulos grandes
- Alto contraste: texto escuro sobre fundo claro, sem cinza-claro em texto
- Botões com no mínimo 48px de altura e área de toque generosa
- Nada de imagens pesadas: use emojis ou ícones leves nos itens
- Nome da barraca: "Barraca do Sol"

Crie a tela inicial (/) com o cardápio em 3 categorias, com abas fixas no topo para pular entre elas:
Bebidas: Água de coco (Coco gelado, servido na fruta, R$ 10), Água mineral (500 ml, sem gás, R$ 5), Refrigerante lata (Coca, Guaraná ou Sprite, R$ 7), Cerveja long neck (Bem gelada, R$ 12), Caipirinha (Limão, cachaça e gelo, R$ 22)
Petiscos: Queijo coalho (Espeto na brasa, R$ 15), Pastel de camarão (Unidade, R$ 14), Batata frita (Porção para 2, R$ 30), Isca de peixe (Porção com limão, R$ 45)
Refeições: Peixe frito com arroz (Prato individual, R$ 48), Moqueca de camarão (Prato individual com arroz, R$ 62)

Cada item mostra nome, descrição de uma linha e preço em R$, com botões grandes de − e + para a quantidade. Quando houver itens escolhidos, uma barra fixa no rodapé mostra "Ver pedido (3 itens) · R$ 42,00".

Guarde o cardápio em um arquivo de dados separado (src/data/cardapio.ts) para facilitar mudanças. Ainda não implemente o envio do pedido.
```
**Teste:** abra no celular (ou no modo celular do navegador), troque de categoria, use + e −, confira a soma no rodapé.

### Fase 2 — Camada de dados, fazer pedido e confirmação
**Objetivo:** o pedido é validado, recebe um número e fica guardado num lugar único que o painel vai ler.

```text
Agora vamos fazer o pedido funcionar. Antes da interface, crie uma camada de dados central:

- src/lib/pedidosStore.ts: um store em memória (Zustand ou React Context) que é a ÚNICA fonte de verdade dos pedidos. Todas as telas leem e escrevem por ele.
- Modelo do pedido: numero (inteiro sequencial), itens (id, nome, quantidade, precoUnitario), total, localizacao (texto, ex: "Guarda-sol 15"), nomeCliente (opcional), status ("recebido" | "em preparo" | "pronto" | "entregue" | "cancelado"), criadoEm e atualizadoEm (ISO).
- O número é gerado dentro do store (maior número existente + 1), nunca no componente, para que dois pedidos enviados ao mesmo tempo não recebam o mesmo número. Novos pedidos são sempre acrescentados à lista, nunca substituem outro.
- Ao iniciar, o store já vem com 3 pedidos de exemplo, com horários relativos ao momento em que o app abre:
  #101 entregue, Guarda-sol 7, Carla, 2 Água de coco + 1 Isca de peixe, criado há 40 min
  #102 em preparo, Guarda-sol 15, João, 1 Batata frita + 2 Cerveja long neck, criado há 15 min
  #103 recebido, Guarda-sol 22, 3 Água mineral + 1 Pastel de camarão, criado há 3 min

Fluxo do pedido:
1. Ao tocar em "Ver pedido", abre uma gaveta com o resumo (itens, quantidades editáveis, total).
2. Campo obrigatório "Número do guarda-sol" (grande, com teclado numérico) e campo opcional "Seu nome ou referência (ex: Ana, chapéu amarelo)".
3. Botão "Enviar pedido". Se o guarda-sol estiver vazio, não envie: destaque o campo em vermelho com a mensagem "Informe o número do seu guarda-sol para sabermos onde entregar". Também não permita enviar com o carrinho vazio.
4. Depois de enviar, limpe o carrinho e leve o cliente para /pedido/:numero, mostrando em destaque "Pedido #104 recebido!", com o número bem grande, o local e os itens.

Use sempre a navegação interna do React Router, sem recarregar a página, porque os dados estão em memória e sumiriam num recarregamento.
```
**Teste:** tente enviar sem guarda-sol (deve bloquear); envie com o guarda-sol 9 e confira que gerou o #104.

### Fase 3 — Painel da barraca
**Objetivo:** a barraca vê os pedidos chegando e muda o status com um toque.

```text
Crie o painel da barraca em /barraca, pensado para um celular ou tablet no balcão, usado por um garçom com pressa.

- Liste os pedidos ativos (recebido, em preparo, pronto) do MAIS ANTIGO para o MAIS RECENTE: quem pediu primeiro é atendido primeiro.
- Cada pedido é um card com: número grande, local em destaque (é para onde o garçom vai), nome se houver, itens com quantidades, horário (HH:mm) e há quantos minutos foi feito, e o status como etiqueta colorida (recebido azul, em preparo amarelo, pronto verde, entregue cinza, cancelado vermelho).
- Um botão principal avança o status com um toque: "Começar preparo" → "Marcar pronto" → "Marcar entregue". Um botão secundário menor "Cancelar" pede confirmação dentro da própria interface, sem alert do navegador.
- Pedidos entregues e cancelados saem da lista ativa e vão para uma seção "Finalizados" abaixo, com aparência apagada e sem botões de ação.
- O painel lê do mesmo store da etapa anterior, então um pedido feito no cardápio aparece aqui na hora. Toda mudança de status grava atualizadoEm.

Adicione um menu simples para navegar entre Cardápio, Painel da barraca e Teste da API.
```
**Teste:** faça um pedido no cardápio, vá pelo menu até o painel e confira que ele aparece no fim da fila. Avance até "entregue" e veja-o ir para Finalizados.

### Fase 4 — API de status e acompanhamento do cliente
**Objetivo:** a rota `GET /api/pedido/:numero` responde 200 ou 404, e o cliente acompanha o pedido por ela.

```text
Agora a API de status. Como o app roda no navegador e os dados estão em memória, crie uma camada de API simulada que se comporte como uma API HTTP de verdade:

- src/lib/api.ts com a função assíncrona getPedido(numero), que representa a rota GET /api/pedido/:numero. Ela devolve { status, body } com um atraso artificial de 300 ms para simular a rede.
- Pedido existente: status 200 e body com numero, itens (nome, quantidade, precoUnitario), total, localizacao, status, horario (criadoEm) e atualizadoEm.
- Pedido inexistente: status 404 e body { "erro": "Pedido não encontrado", "numero": <numero> }.
- Número inválido (ex: "abc"): status 400 e body { "erro": "Número de pedido inválido" }.
- Crie a página /api/pedido/:numero, que chama getPedido e mostra apenas o status code e o JSON formatado, para que a rota exista e possa ser aberta.
- Refaça a tela /pedido/:numero para consumir getPedido (e não ler o store diretamente). Ela mostra o status numa linha do tempo visual (recebido → em preparo → pronto → entregue) e consulta a API de novo a cada 5 segundos, para o cliente ver a mudança sem recarregar. Se vier 404, mostre "Não encontramos o pedido #X. Confira o número."
- Na tela inicial, adicione um botão "Acompanhar meu pedido" que pede o número e leva para /pedido/:numero.
```
**Teste:** abra o acompanhamento do #104, mude o status dele no painel e volte: a linha do tempo deve mudar sozinha em até 5 segundos.

### Fase 5 — Tela de teste da API
**Objetivo:** o avaliador consegue testar 200 e 404 sem esforço.

```text
Crie a tela /teste-api para testar a rota GET /api/pedido/:numero:

- Campo para digitar o número do pedido e botão "Consultar API".
- Mostre a requisição feita (ex: GET /api/pedido/102), o status code em destaque (verde para 200, vermelho para 404 e 400), o tempo de resposta em ms e o JSON retornado, formatado em fonte monoespaçada.
- Atalhos de um toque: "101 (entregue)", "102 (em preparo)", "103 (recebido)" e "999 (inexistente)".
- Ela deve chamar exatamente a mesma função getPedido usada no acompanhamento do cliente.
```
**Teste:** consulte 102 (deve dar 200), 999 (404), abc (400) e o número do pedido que você acabou de criar.

### Fase 6A — Painel para dias de pico (opcionais)
**Objetivo:** cobrir três opcionais de uma vez — contador por status, filtro e histórico separado.

```text
Melhorias no painel da barraca para dias de pico:

- No topo, contadores por status (ex: Recebidos 3 · Em preparo 2 · Prontos 1 · Entregues 8 · Cancelados 1). Tocar em um contador filtra a lista para aquele status; "Todos" volta à lista completa.
- Separe em duas abas: "Ativos" (ordem de chegada, do mais antigo ao mais recente) e "Histórico" (entregues e cancelados, do mais recente ao mais antigo).
- Destaque em laranja os pedidos ativos parados há mais de 15 minutos no mesmo status.
- Quando um pedido novo chegar, mostre por alguns segundos o aviso "Novo pedido #105 — Guarda-sol 9". Adicione um botão "Ativar som" para tocar um bipe curto a cada pedido novo (navegadores bloqueiam som automático sem um toque do usuário).
```
**Teste:** crie dois pedidos, filtre por "recebido", entregue um e confira que ele vai para Histórico.

### Fase 6B — Melhorias para o cliente (opcionais)
**Objetivo:** estimativa de espera, cancelamento pelo cliente e aviso de pedido duplicado.

```text
Melhorias para o cliente:

1. Estimativa de espera: na tela de acompanhamento, mostre "Previsão: ~X min", calculada como 5 min + 3 min por pedido ativo (recebido ou em preparo) criado antes deste. Esconda quando o status for pronto, entregue ou cancelado.
2. Cancelamento pelo cliente: botão "Cancelar pedido" visível por até 2 minutos depois da criação e só enquanto o status for "recebido", com contagem regressiva. Depois disso, mostre "Para cancelar, fale com o garçom".
3. Pedido duplicado: se o mesmo guarda-sol enviar outro pedido em menos de 2 minutos, não bloqueie (podem ser duas pessoas), mas pergunte antes: "O guarda-sol 15 já fez o pedido #104 há 1 min. Enviar outro mesmo assim?", com os botões "Enviar outro" e "Ver pedido #104".
```
**Teste:** faça dois pedidos seguidos no mesmo guarda-sol; cancele um dentro de 2 minutos; confira a previsão mudando quando um pedido à frente for entregue.

### Fase 7 — Revisão mobile ("teste do sol")
**Objetivo:** deixar registrado no histórico que você revisou a experiência de uso real.

```text
Faça uma revisão de usabilidade mobile em todas as telas do cliente, pensando em sol forte e mãos molhadas:
- Área de toque mínima de 48x48px em todos os botões, com pelo menos 8px entre eles
- Contraste mínimo WCAG AA (4.5:1) em todo o texto
- No máximo 3 toques do "Ver pedido" até o pedido enviado
- Campo do guarda-sol com teclado numérico (inputMode numeric)
- Estados de carregamento e de erro claros quando a API demorar ou falhar
Antes de mudar, liste o que não atende a esses critérios; depois corrija e me diga o que mudou.
```
**Teste:** abra o link publicado no seu celular, de preferência ao ar livre, e faça um pedido completo com uma mão só.

### Fase 8 — Sincronização entre telas (escolha uma opção)
**Objetivo:** atacar a limitação "a memória é de um navegador só". Esta fase é opcional, mas responde a várias perguntas da avaliação.

**Opção A (leve, 1 prompt):** sincroniza abas do mesmo navegador e sobrevive ao recarregar. Não resolve celular + notebook.
```text
Mantenha o store como fonte única, mas salve os pedidos no localStorage e escute o evento "storage", para que o painel aberto numa aba receba na hora os pedidos feitos no cardápio aberto em outra aba do mesmo navegador. Se o localStorage estiver vazio, carregue os 3 pedidos de exemplo. Adicione no painel um botão discreto "Restaurar dados de exemplo", que apaga tudo e volta aos pedidos 101, 102 e 103.
```

**Opção B (robusta, mais trabalho):** usa o Lovable Cloud (banco de dados) para que celular e painel conversem de verdade, com API HTTP real.
```text
Quero sair dos dados em memória para uma versão persistente usando o Lovable Cloud:
- Crie a tabela pedidos com os mesmos campos do modelo atual; o número do pedido deve ser gerado pelo banco (sequência começando em 101), para nunca repetir.
- Insira os 3 pedidos de exemplo (101 entregue, 102 em preparo, 103 recebido).
- Crie uma função de backend que responda GET /pedido/:numero com status HTTP 200 e o JSON do pedido, ou 404 com { "erro": "Pedido não encontrado" }.
- Faça getPedido, o painel e o envio de pedido usarem o banco, e assine atualizações em tempo real no painel para que pedidos novos apareçam sem recarregar.
- Mantenha a página /api/pedido/:numero e a tela /teste-api funcionando, agora chamando a função de backend.
```
Se escolher a B, reveja a seção "Decisões a justificar": várias respostas mudam (os dados deixam de sumir ao recarregar). Faça a B só depois de tudo funcionando, para ter uma versão estável à qual voltar.

### Fase 9 — Auditoria final antes de publicar
**Objetivo:** mostrar pensamento crítico e pegar falhas antes do avaliador.

```text
Sem alterar nada ainda, revise o app inteiro contra este checklist e me diga, item por item, o que está atendido e o que não está:
1. Cardápio com pelo menos 8 itens em pelo menos 2 categorias, legível no celular
2. Pedido exige guarda-sol e gera número de confirmação
3. GET /api/pedido/:numero devolve 200 com número, itens, localização, status e horário, e 404 com mensagem clara para número inexistente
4. Acompanhamento do cliente consome a API
5. Painel lista ativos do mais antigo ao mais recente, mostra número, local, itens, horário e status, permite mudar status, e diferencia entregues e cancelados
6. Tela de teste da API mostra JSON e status code para pedidos existentes e inexistentes
7. Pedidos 101 (entregue), 102 (em preparo) e 103 (recebido) existem ao abrir o app
```
Corrija o que falhar em prompts separados, usando os modelos da próxima seção.

## Prompts de correção
Todo prompt de correção segue a mesma estrutura: o que eu esperava, o que aconteceu, como reproduzir e o que não pode ser alterado.

```text
Esperado: ...
Aconteceu: ...
Para reproduzir: 1) ... 2) ... 3) ...
Não altere: ...
```

**Pedido não aparece no painel**
```text
Esperado: um pedido enviado no cardápio aparece no fim da lista de ativos em /barraca.
Aconteceu: o pedido #104 aparece na confirmação, mas não no painel.
Para reproduzir: 1) Adicione 1 Água de coco 2) Envie com guarda-sol 9 3) Abra o painel pelo menu.
Verifique se o cardápio e o painel usam a mesma instância do pedidosStore. Não altere o visual das telas.
```

**Pedidos somem ao trocar de tela**
```text
Esperado: ao navegar entre Cardápio e Painel pelo menu, os pedidos continuam lá.
Aconteceu: depois de navegar, só aparecem os pedidos de exemplo; o que eu criei sumiu.
Suspeito de que algum link recarrega a página inteira (ex: <a href>) em vez de usar o Link do React Router. Troque todos os links internos pela navegação do React Router.
```

**API não devolve 404**
```text
Esperado: consultar o pedido 999 na tela de teste mostra status 404 em vermelho e { "erro": "Pedido não encontrado", "numero": 999 }.
Aconteceu: aparece status 200 com um objeto vazio (ou a tela fica em branco).
Corrija getPedido em src/lib/api.ts para devolver 404 quando o número não existir. Não altere o formato da resposta 200.
```

**Painel fora de ordem**
```text
Esperado: pedidos ativos do mais antigo (topo) ao mais recente (fim), pela data de criação.
Aconteceu: o #104 aparece acima do #102.
Ordene os ativos por criadoEm crescente. A aba Histórico continua do mais recente ao mais antigo.
```

**Um ajuste quebrou outra coisa**
```text
A última alteração (filtro por status) fez o botão "Marcar pronto" parar de funcionar. Desfaça apenas a mudança do filtro e mantenha o resto. Depois vamos implementar o filtro de outra forma, sem mexer nos botões de status.
```

Se o Lovable insistir no erro após duas tentativas, use o histórico de versões dele para voltar à última versão boa e tente uma abordagem diferente — e registre isso no log.

## Checklist de testes antes de entregar
Rode este checklist no link publicado, numa janela anônima e no celular. Cada item corresponde a um critério de "Atende" ou de reprovação da rubrica.

**Ao abrir o app**
- [ ] O link abre sem login, inclusive em janela anônima
- [ ] Os pedidos 101 (entregue), 102 (em preparo) e 103 (recebido) aparecem no painel

**Cliente**
- [ ] Cardápio com 11 itens em 3 categorias, legível no celular
- [ ] Envio sem guarda-sol é bloqueado com mensagem clara
- [ ] Envio com guarda-sol gera número de confirmação (104, 105…)
- [ ] O acompanhamento mostra o status e muda sozinho quando o painel atualiza

**Barraca**
- [ ] O pedido recém-criado aparece no fim da fila de ativos
- [ ] Dá para avançar recebido → em preparo → pronto → entregue, e cancelar
- [ ] Entregues e cancelados ficam visualmente distintos

**API**
- [ ] /teste-api com 102 → status 200 e JSON com número, itens, localização, status e horário
- [ ] /teste-api com 999 → status 404 e mensagem de erro em JSON
- [ ] /teste-api com o pedido que você acabou de criar → status 200
- [ ] Abrir /api/pedido/102 direto na barra de endereço mostra o JSON

**Opcionais e entrega**
- [ ] Pelo menos um opcional funcionando (contador, filtro, histórico, previsão, cancelamento ou duplicado)
- [ ] Histórico de prompts completo, em ordem, sem edição

## Decisões a justificar
As respostas abaixo valem para a versão em memória (fases 1 a 7). Se fizer a Fase 8B, ajuste as respostas sobre recarregar e simultaneidade.

### As 4 restrições do enunciado

| Restrição | O que eu decidi | Limite que reconheço | Como seria em produção |
|---|---|---|---|
| Identificação do cliente | Guarda-sol obrigatório + nome opcional; o número do pedido é a chave única | O cliente pode digitar o guarda-sol errado | QR code em cada guarda-sol que já preenche o local |
| Pedidos simultâneos | Um store único; número gerado nele; pedidos sempre acrescentados, nunca sobrescritos | Só vale dentro de um navegador; dois celulares não compartilham memória | Banco de dados gerando o número (sequência) e transações |
| Estado dos dados | Em memória, com 3 pedidos de exemplo recarregados ao iniciar | Recarregar a página apaga os pedidos novos | Banco persistente (ex: Postgres via Lovable Cloud/Supabase), API real e backup |
| Experiência mobile | Fonte de 18px, botões de 48px, alto contraste, 3 toques para pedir, teclado numérico, sem imagens pesadas | Sem modo offline: se o 4G cair no envio, o pedido não sai | App instalável (PWA) com fila de envio e reenvio automático |

### Perguntas da avaliação complementar

**Dois clientes no guarda-sol 15 ao mesmo tempo: o sistema distingue?** Sim. Cada pedido tem número próprio, e o nome ou referência opcional ajuda o garçom na entrega. O aviso de duplicado (Fase 6B) pergunta, mas não bloqueia, porque duas pessoas podem dividir o guarda-sol.

**O que acontece se a aplicação for recarregada?** Os pedidos novos somem e voltam só os 3 de exemplo. Em produção, os pedidos ficariam num banco de dados, e o app só os leria e exibiria.

**Como a barraca sabe que chegou pedido novo sem recarregar?** No protótipo, o painel lê um store reativo, então atualiza na hora no mesmo navegador, com aviso visual e som. Em produção, usaria atualização em tempo real (websocket, como o Realtime do Supabase), com consulta periódica como reserva.

**Por que 404 e não um objeto vazio?** O status code é o contrato do HTTP: 200 diz "deu certo", 404 diz "isso não existe". Um objeto vazio com 200 obrigaria cada tela a adivinhar se é erro, e esconderia o problema de quem monitora a API. Com 404, o cliente mostra "pedido não encontrado" sem ambiguidade.

**Se o cardápio mudar, como atualizar?** Hoje ele está num arquivo separado (src/data/cardapio.ts), então mudar é editar um arquivo e publicar de novo. Em produção, seria uma tabela no banco com uma tela de administração para o dono mudar preço e marcar itens como "esgotado" na hora.

**Funciona com 10 pedidos simultâneos? E com 100?** Com 10 no mesmo navegador, sim: o JavaScript processa um evento por vez e a numeração é centralizada. Com pedidos de 10 ou 100 celulares diferentes, não, porque não há servidor compartilhado. Com 100, além do backend, o gargalo vira a cozinha: seria preciso filtrar e agrupar a fila, mostrar tempo de espera real e poder pausar novos pedidos.

### Sábado com 200 clientes
Resposta honesta: com este protótipo, ainda não. Ele prova o fluxo, mas falta o que só aparece em operação real. Para virar "sim", eu mudaria nesta ordem:
1. **Backend compartilhado e tempo real** — sem isso, o pedido do celular não chega ao balcão. É a condição número um.
2. **Login no painel** — hoje qualquer pessoa que souber o endereço /barraca pode mudar ou cancelar pedidos.
3. **QR code por guarda-sol** — elimina digitação e erro de local, e reduz o pedido a um toque a menos.
4. **Controle de fila** — pausar pedidos quando a cozinha lotar, previsão de espera com base no tempo real de preparo, item "esgotado".
5. **Pagamento** — Pix no pedido ou "pagar na entrega" sinalizado no card, para o garçom não perder tempo com troco e conferência.
6. **Tolerância a 4G ruim** — fila local de envio e reenvio automático quando a conexão voltar.

O argumento central: o valor do sistema está na conexão entre os dois lados. O protótipo mostra essa conexão funcionando; o item 1 é o que a torna confiável fora de um único navegador.
