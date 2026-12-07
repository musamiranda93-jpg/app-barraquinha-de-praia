# Histórico de prompts: Barraca do Sol

**Projeto:** Barraquinha Digital, sistema de pedidos para barraca de praia
**Aplicação publicada:** https://app-barraquinha-de-praia.vercel.app/
**Código:** https://github.com/musamiranda93-jpg/app-barraquinha-de-praia (privado)

## Como ler este histórico

- **Ferramenta usada:** o enunciado pede o Lovable. Este projeto foi feito com o **Claude Code** (assistente de programação da Anthropic, modelo Claude Opus), no terminal do meu computador. No prompt 3 decidi não usar o Lovable e pedi que a IA desenvolvesse a aplicação nas linguagens mais adequadas.
- **Prompts sem edição:** cada prompt está exatamente como eu escrevi, inclusive com os erros de digitação, em ordem cronológica e com data e hora de Brasília. Nenhum prompt desta conversa foi retirado. Os que não são sobre o código (como o 8) também estão aqui. A única mensagem anterior na mesma sessão ("faca o deploy", 03/12 às 12:12) era sobre outro projeto, um site pessoal, e não sobre este app.
- **"O que aconteceu":** as respostas e ações da IA estão resumidas. Elas não são prompts meus; servem para mostrar como cada prompt foi interpretado e o que precisou ser corrigido.

## Resumo da linha do tempo

| # | Data e hora | Prompt (resumo) | Resultado |
|---|---|---|---|
| 1 | 03/12 12:15 | Criar a pasta do projeto | Pasta criada; a IA pergunta para quem é o app |
| 2 | 03/12 12:16 | Plano completo em 9 fases para o Lovable | Plano salvo em `PLANO.md`; a IA não escreve código para não substituir o processo no Lovable |
| 3 | 03/12 12:18 | "Não quero usar o Lovable" | Decisão de stack: a IA constrói o app inteiro em Node.js puro |
| 4 | 03/12 12:23 | "demora muito ?" | Enviado no meio do desenvolvimento |
| 5 | 03/12 13:17 | Criar o repositório no GitHub | Repositório privado criado e enviado |
| 6 | 03/12 13:59 | Como executar e ver o resultado | Servidor iniciado e navegador aberto |
| 7 | 03/12 16:35 | Executar o app | O servidor tinha parado por falta de memória; foi reiniciado |
| 8 | 04/12 17:15 | Acesso ao WhatsApp | Não é possível; a IA explica como abrir no celular |
| 9 | 07/12 09:23 | Onde está a pasta do projeto | Caminho informado |
| 10 | 07/12 09:27 | Log de erro do build na Vercel | Diagnóstico: só 6 arquivos enviados; criada a entrada para a Vercel |
| 11 | 07/12 09:33 | Executar o app | App aberto localmente |
| 12 | 07/12 09:35 | Analisar o erro do site na Vercel | Erro 500 diagnosticado; `server.js` adaptado para a Vercel |
| 13 | 07/12 09:37 | Deploy da versão atualizada | Publicado e testado no ar |
| 14 | 07/12 09:40 | Conferir o app contra o enunciado | Obrigatórias e opcionais atendidas; riscos de entrega apontados |
| 15 | 07/12 09:42 | Criar este histórico de prompts | Este documento |

---

## Prompt 1 · 03/12/2026 12:15

```
vamos comecar um novo projeto , preciso que crie uma pasta para esse novo projeto com o nome de app para barriquinha de praoa
```

**O que aconteceu:** a IA criou a pasta `app-barraquinha-de-praia` e perguntou para quem era o app (dono da barraca ou cliente), onde ele rodaria e se eu queria um repositório no GitHub.

---

## Prompt 2 · 03/12/2026 12:16

Colei um plano completo, que eu tinha preparado antes, para construir o app no Lovable em 9 fases. Ele traz as decisões de produto, as telas, o modelo de dados, o cardápio, os pedidos de exemplo, um prompt por fase, os prompts de correção, o checklist de testes e as respostas às perguntas do avaliador. O texto, como foi colado, está no **Anexo A**, no fim deste documento.

**O que aconteceu:** a IA salvou o plano em `PLANO.md` e criou um modelo vazio de registro de prompts. Ela não escreveu o código. A justificativa foi que, como a avaliação conta os prompts enviados ao Lovable, escrever o código fora dele esconderia o meu processo. Ela sugeriu enviar o prompt da Fase 1 ao Lovable.

---

## Prompt 3 · 03/12/2026 12:18

```
EU NAO QUERO USAR O LOVEBLE QUE QUE VOCE DESENVOLVA A APLICACAO UTILIZANDO AS LINQUAGENS MAIS ADEQUADAS
```

**Decisão:** trocar o Lovable por desenvolvimento direto com a IA, usando as tecnologias mais adequadas ao problema.

**O que aconteceu:** a IA usou o plano do prompt 2 como especificação e construiu o app inteiro numa única etapa longa.

- **Escolhas de tecnologia:**
  - **Servidor e API:** Node.js puro, sem frameworks nem dependências. A API responde 200, 404 e 400 de verdade, e todos os aparelhos compartilham os mesmos pedidos.
  - **Telas:** HTML, CSS e JavaScript puros. A página é leve para o 4G fraco da praia.
  - **Tempo real:** Server-Sent Events. O painel recebe pedidos novos sem recarregar.
  - **Testes:** 28 testes automáticos, com o `node:test`.
- **Telas:** cardápio com gaveta de fechar pedido, acompanhamento, painel da barraca e teste da API.
- **Regras:** guarda-sol obrigatório, aviso de pedido duplicado em menos de 2 min, cancelamento pelo cliente em até 2 min, status que só avança na ordem e preço sempre vindo do servidor.
- **Erros que a própria IA encontrou e corrigiu:**
  1. A verificação de sintaxe achou um parêntese a mais na tela de teste da API.
  2. Ao abrir as telas num navegador automatizado, apareceu o texto "[object HTMLElement]" no lugar de partes da tela. A causa era uma função que não aceitava listas de elementos. A IA criou a função `trocar()` e a aplicou em todas as telas.
  3. As capturas de tela travavam no painel, por causa da conexão em tempo real. A IA mudou a forma de capturar.
  4. **Segurança:** o servidor aceitava conexões de qualquer rede, o que expunha o painel sem login. O padrão passou a ser só o próprio computador, e `npm run rede` libera o acesso pelo Wi-Fi quando necessário.
- **Teste de ponta a ponta na tela de um celular (390 px):** o cardápio cabe na tela, o envio sem guarda-sol é bloqueado, o pedido #104 é criado, aparece no painel na ordem certa, os status avançam, o cancelamento pede confirmação, o acompanhamento atualiza sozinho para "Pronto", a tela de teste mostra 404 e 200 e o aviso de duplicado aparece.
- **Documentação:** o `README.md` responde às 4 restrições, às 6 perguntas do avaliador e ao "sábado com 200 clientes".

---

## Prompt 4 · 03/12/2026 12:23 (enviado durante o desenvolvimento)

```
demora muito ?
```

**O que aconteceu:** a pergunta chegou enquanto a IA construía o app. Ela respondeu e continuou o trabalho.

---

## Prompt 5 · 03/12/2026 13:17

```
pode criar o repositorio no github
```

**O que aconteceu:** a IA criou o repositório privado `app-barraquinha-de-praia` no GitHub e enviou o código. Houve dois tropeços. A mensagem do commit saiu com um caractere invisível no início, e a IA corrigiu antes de enviar. O terminal mostrou um falso erro, mas o envio tinha funcionado.

---

## Prompt 6 · 03/12/2026 13:59

```
como faco para executar e ver o resultado final
```

**O que aconteceu:** a IA iniciou o servidor, confirmou que a API respondia, abriu o navegador em `http://localhost:3000` e explicou como testar cada lado: cliente, painel e a conexão em tempo real com duas janelas. Mais tarde o servidor foi encerrado porque o computador ficou com pouca memória.

---

## Prompt 7 · 03/12/2026 16:35

```
favor executar o app
```

**O que aconteceu:** a IA reiniciou o servidor, desta vez como um processo independente, para não ser encerrado junto com a sessão, e abriu o navegador.

---

## Prompt 8 · 04/12/2026 17:15

```
voce consegue acessar meu whatssap ?
```

**O que aconteceu:** a IA respondeu que não tem acesso ao WhatsApp. Ela explicou que o endereço `localhost` só funciona no próprio computador e apresentou as alternativas: abrir no celular pelo mesmo Wi-Fi ou publicar o app na internet.

---

## Prompt 9 · 07/12/2026 09:23

```
qual a pasta do meu prijeto barrado do sol ?
```

**O que aconteceu:** a IA informou o caminho da pasta e o endereço do repositório.

---

## Prompt 10 · 07/12/2026 09:27

Colei o log de erro da primeira tentativa de publicar o app na Vercel, seguido do pedido de correção:

```
09:25:16.458 Running build in Washington, D.C., USA (East) – iad1
09:25:16.459 Build machine configuration: 2 cores, 8 GB
09:25:16.519 Retrieving list of deployment files...
09:25:16.665 Previous build caches not available.
09:25:16.869 Downloading 6 deployment files...
09:25:18.314 Running "vercel build"
09:25:18.331 Vercel CLI 68.6.0
09:25:19.524 Warning: Detected "engines": { "node": ">=20" } in your `package.json` that will automatically upgrade when a new major Node.js Version is released. Learn More: https://vercel.link/node-version
09:25:19.559 Installing dependencies...
09:25:20.521 npm warn Unknown env config "cache-dir". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.
09:25:20.582 
09:25:20.583 up to date in 690ms
09:25:20.679 Error: [BUILD_FAILED] Build failed with 2 errors:
09:25:20.680 
09:25:20.680 [UNRESOLVED_IMPORT] Error: Could not resolve './src/cardapio.js' in server.js
09:25:20.680     ╭─[ server.js:12:28 ]
09:25:20.680     │
09:25:20.681  12 │ import { CATEGORIAS } from './src/cardapio.js';
09:25:20.681     │                            ─────────┬─────────  
09:25:20.682     │                                     ╰─────────── Module not found.
09:25:20.682 ────╯
09:25:20.682 
09:25:20.682 [UNRESOLVED_IMPORT] Error: Could not resolve './src/store.js' in server.js
09:25:20.682     ╭─[ server.js:13:54 ]
09:25:20.682     │
09:25:20.682  13 │ import { criarStore, ErroApi, lerNumeroPedido } from './src/store.js';
09:25:20.683     │                                                      ────────┬───────  
09:25:20.683     │                                                              ╰───────── Module not found.
09:25:20.683 ────╯
09:25:20.683 
09:25:20.683 Fix: Review the build output above and fix the reported error before running `vercel build` again.


 corrigir esses itens
```

**O que aconteceu:**
- **Causa do erro:** a Vercel recebeu só 6 arquivos ("Downloading 6 deployment files"), sem as pastas `src/` e `public/`.
- **Segundo problema, que viria logo depois:** a Vercel não mantém um servidor ligado como o `npm start`. Ela chama uma função a cada acesso.
- **O que a IA criou:**
  - `api/index.js`: entrada para a Vercel.
  - `vercel.json`: manda todas as rotas para essa entrada e inclui as pastas necessárias.
- **Teste:** feito localmente, simulando a Vercel.
- **Alerta da IA:** na Vercel, os pedidos em memória podem sumir quando o servidor esfria.

---

## Prompt 11 · 07/12/2026 09:33

```
executar o barraca do sol
```

**O que aconteceu:** o servidor local já estava no ar. A IA confirmou que a API respondia e abriu o navegador.

---

## Prompt 12 · 07/12/2026 09:35

```
https://app-barraquinha-de-praia.vercel.app/ analise o porque esta dando erro
```

**O que aconteceu:**
- **Diagnóstico:** a IA testou cada rota do site. CSS e JavaScript abriam, mas as telas e a API davam erro 500 (`FUNCTION_INVOCATION_FAILED`).
- **Causa:** a Vercel estava usando a versão antiga do GitHub. Nela, o `server.js` só funcionava com `npm start` e não oferecia outra forma de ser chamado.
- **Correção:**
  - O `server.js` passou a exportar um "handler" que a Vercel consegue chamar, e o `npm start` continua funcionando igual.
  - Se os arquivos mudarem de lugar, o servidor também procura a pasta `public` na pasta de trabalho.
- **Teste:** feito localmente; os 28 testes continuaram passando.

---

## Prompt 13 · 07/12/2026 09:37

```
faça o deploy da versao atualizada
```

**O que aconteceu:** a IA fez o commit e enviou ao GitHub. A Vercel publicou sozinha, e a IA conferiu o site no ar:

| Teste | Resultado |
|---|---|
| Telas e arquivos (CSS, JavaScript) | 200 |
| `/api/pedido/102` | 200 |
| `/api/pedido/999` | 404 |
| `/api/pedido/abc` | 400 |
| Tempo real | conecta |
| Pedido de teste #104 | criado, consultado e cancelado |

---

## Prompt 14 · 07/12/2026 09:40

```
"C:\Users\Musa Miranda\Downloads\Barraquinha de Praia Digital (1).docx" analise esse documento e verifique se minha aplicação atende todos os requisitos
```

**O que aconteceu:** a IA comparou o enunciado com o código e com o site no ar.

- **Funcionalidades:** as 5 obrigatórias, os 3 pedidos de exemplo e as 6 opcionais estão atendidos.
- **Riscos apontados:**
  1. O histórico de prompts estava vazio.
  2. O enunciado pede o Lovable, e o app foi feito com o Claude Code.
  3. Na Vercel, os pedidos em memória podem sumir ou não aparecer no painel se houver mais de uma cópia do servidor. A IA observou isso no próprio site: o pedido #104 do teste anterior tinha sumido.

---

## Prompt 15 · 07/12/2026 09:42

```
Crie um historico de prompt completo com todo desenvolvimento
```

**O que aconteceu:** a IA montou este documento a partir do registro da conversa, com os prompts copiados sem edição.

---

## Reflexão sobre o processo

- **A decisão mais importante foi minha, no prompt 3:** trocar o Lovable por desenvolvimento direto com a IA. O plano do prompt 2 já trazia as decisões de produto: guarda-sol obrigatório, número sequencial, 3 pedidos de exemplo, mobile primeiro e as respostas às restrições. Isso permitiu que a IA construísse tudo de uma vez a partir de uma especificação clara.
- **A iteração aparece nos erros encontrados e corrigidos:**
  - Na construção: a tela que mostrava "[object HTMLElement]" e o servidor exposto na rede sem login.
  - Na publicação: o build com arquivos faltando (prompt 10) e o erro 500 no ar (prompt 12). Nesses dois, eu trouxe o problema concreto, com o log e a URL, e a IA diagnosticou a causa antes de corrigir.
- **Limites que reconheço:**
  - Os pedidos ficam em memória e somem quando o servidor reinicia.
  - O painel não tem login.
  - Numa versão real, seriam necessários um banco de dados, login para a barraca e QR code por guarda-sol. A lista completa, em ordem de prioridade, está no `README.md`, em "Sábado com 200 clientes".

---

## Anexo A: texto completo do prompt 2 (como foi colado)

````
Visão geral
O plano é construir o app em 9 fases curtas, um prompt por fase, testando entre uma e outra. Assim o histórico de prompts mostra raciocínio e iteração, que pesam tanto quanto o app funcionando.
O problema em uma frase: a barraca não tem falta de demanda, tem falta de organização — o cliente precisa pedir sem esperar o garçom, e a barraca precisa ver e ordenar os pedidos.
Decisões de produto (tome antes de abrir o Lovable)
Decisão
Escolha
Por quê
Identificação do cliente
Número do guarda-sol (obrigatório) + nome ou referência (opcional, ex: "Ana, chapéu amarelo")
Sem cadastro, um campo só. O nome ajuda o garçom quando há duas pessoas no mesmo guarda-sol
Chave do pedido
Número sequencial (101, 102, 103…) gerado pela camada de dados
Fácil de falar em voz alta; nunca repete, mesmo com pedidos no mesmo segundo
Fluxo do cliente
Escolher itens → "Ver pedido" → guarda-sol → "Enviar"
No máximo 3 toques depois de escolher os itens
Dados
Em memória, com 3 pedidos de exemplo carregados ao iniciar
É o que o enunciado pede; a limitação vira argumento na justificativa
API
Camada de API simulada que devolve status code (200/404) e JSON, com a rota /api/pedido/:numero
O Lovable gera um app de navegador; sem backend, a API precisa ser simulada (ver Arquitetura)
Visual
Alto contraste, fonte de 18px, botões de 48px, sem imagens pesadas
Sol nos olhos, mãos molhadas, 4G fraco
Cada tela em uma linha
Tela
Rota
Quem usa
O que faz
Cardápio
/
Cliente
Mostra os itens por categoria e monta o pedido com botões + e −
Fechar pedido
gaveta sobre o cardápio
Cliente
Resume o pedido, pede o guarda-sol, valida e envia
Acompanhamento
/pedido/:numero
Cliente
Confirma o número do pedido e mostra o status, consumindo a API
Painel da barraca
/barraca
Garçom / balcão
Lista os pedidos por ordem de chegada e avança o status com 1 toque
Teste da API
/teste-api
Avaliador
Consulta a API e mostra o JSON e o status code
Rota da API
/api/pedido/:numero
Avaliador / outras telas
Devolve o pedido em JSON, ou erro 404
Arquitetura
Todas as telas leem e escrevem em um único "store" de pedidos em memória; a tela do cliente e a tela de teste consultam esse store só através da camada de API. É essa conexão única que garante que o pedido feito no cardápio aparece no painel.
Modelo do pedido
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
Fluxo de status: recebido → em preparo → pronto → entregue. O cancelamento só é possível a partir de "recebido" ou "em preparo".
Cardápio sugerido (11 itens, 3 categorias)
Categoria
Item
Descrição curta
Preço
Bebidas
Água de coco
Coco gelado, servido na fruta
R$ 10,00
Bebidas
Água mineral
Garrafa 500 ml, sem gás
R$ 5,00
Bebidas
Refrigerante lata
Coca, Guaraná ou Sprite
R$ 7,00
Bebidas
Cerveja long neck
Bem gelada
R$ 12,00
Bebidas
Caipirinha
Limão, cachaça e gelo
R$ 22,00
Petiscos
Queijo coalho
Espeto na brasa com orégano
R$ 15,00
Petiscos
Pastel de camarão
Unidade, massa crocante
R$ 14,00
Petiscos
Batata frita
Porção para 2 pessoas
R$ 30,00
Petiscos
Isca de peixe
Porção com limão e molho
R$ 45,00
Refeições
Peixe frito com arroz
Prato individual com salada
R$ 48,00
Refeições
Moqueca de camarão
Prato individual com arroz
R$ 62,00
Pedidos de exemplo (carregados ao iniciar)
Os horários são relativos ao momento em que o app abre, para parecerem recentes em qualquer dia de avaliação.
Número
Status
Local
Itens
Criado há
101
entregue
Guarda-sol 7 (Carla)
2 Água de coco, 1 Isca de peixe
40 min
102
em preparo
Guarda-sol 15 (João)
1 Batata frita, 2 Cerveja long neck
15 min
103
recebido
Guarda-sol 22
3 Água mineral, 1 Pastel de camarão
3 min
Como a API funciona no Lovable
O Lovable gera um app que roda no navegador (React). Sem backend, não existe um servidor para responder GET /api/pedido/:numero de verdade. A solução é uma camada de API simulada: uma função getPedido(numero) que se comporta como HTTP e devolve um status code e um JSON. A rota /api/pedido/:numero existe como página que exibe esse JSON, e o acompanhamento do cliente e a tela de teste usam a mesma função.
Resposta para pedido existente (status 200):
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
Resposta para pedido inexistente (status 404):
{ "erro": "Pedido não encontrado", "numero": 999 }
Dois cuidados com dados em memória:
• Recarregar a página zera tudo. Abrir uma URL digitando na barra do navegador também recarrega. Por isso a navegação entre telas tem de ser interna (menu do app), e não por links que recarregam a página.
• A memória é de um navegador só. Um pedido feito no celular não aparece no painel aberto no notebook. Para demonstrar, use cliente e painel no mesmo navegador. A Fase 8 traz duas formas de melhorar isso.
Como registrar o histórico de prompts
Copie cada prompt para o log no momento em que enviar, exatamente como escreveu — inclusive os que falharam e as correções. O enunciado proíbe editar ou filtrar depois.
#
Data/hora
Fase
Prompt (texto exato)
O que aconteceu
Decisão seguinte
1
06/12 14:05
1 – Cardápio
(colar aqui)
Gerou o cardápio, mas a fonte ficou pequena no celular
Pedir fonte de 18px e botões maiores
2





Dicas:
• Os prompts da próxima seção são uma base. Reescreva com suas palavras e acrescente o que você observar nos testes — é isso que mostra seu raciocínio.
• A coluna "Decisão seguinte" é o que transforma uma lista de prompts em evidência de pensamento crítico. Preencha mesmo quando der certo.
• Se quiser, abra o histórico com uma linha dizendo que o planejamento foi feito com apoio de IA. Isso conta como processo, não como atalho.
• O próprio chat do Lovable guarda as mensagens; use-o como cópia de segurança, não como única fonte.
Sequência de prompts
As fases 1 a 5 entregam tudo o que é obrigatório; as fases 6 a 9 levam ao nível "Supera". Envie um prompt por vez e só avance depois de passar no teste da fase.
Fase 1 — Base e cardápio
Objetivo: ter o cardápio bonito e legível no celular, ainda sem envio.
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
Teste: abra no celular (ou no modo celular do navegador), troque de categoria, use + e −, confira a soma no rodapé.
Fase 2 — Camada de dados, fazer pedido e confirmação
Objetivo: o pedido é validado, recebe um número e fica guardado num lugar único que o painel vai ler.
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
Teste: tente enviar sem guarda-sol (deve bloquear); envie com o guarda-sol 9 e confira que gerou o #104.
Fase 3 — Painel da barraca
Objetivo: a barraca vê os pedidos chegando e muda o status com um toque.
Crie o painel da barraca em /barraca, pensado para um celular ou tablet no balcão, usado por um garçom com pressa.

- Liste os pedidos ativos (recebido, em preparo, pronto) do MAIS ANTIGO para o MAIS RECENTE: quem pediu primeiro é atendido primeiro.
- Cada pedido é um card com: número grande, local em destaque (é para onde o garçom vai), nome se houver, itens com quantidades, horário (HH:mm) e há quantos minutos foi feito, e o status como etiqueta colorida (recebido azul, em preparo amarelo, pronto verde, entregue cinza, cancelado vermelho).
- Um botão principal avança o status com um toque: "Começar preparo" → "Marcar pronto" → "Marcar entregue". Um botão secundário menor "Cancelar" pede confirmação dentro da própria interface, sem alert do navegador.
- Pedidos entregues e cancelados saem da lista ativa e vão para uma seção "Finalizados" abaixo, com aparência apagada e sem botões de ação.
- O painel lê do mesmo store da etapa anterior, então um pedido feito no cardápio aparece aqui na hora. Toda mudança de status grava atualizadoEm.

Adicione um menu simples para navegar entre Cardápio, Painel da barraca e Teste da API.
Teste: faça um pedido no cardápio, vá pelo menu até o painel e confira que ele aparece no fim da fila. Avance até "entregue" e veja-o ir para Finalizados.
Fase 4 — API de status e acompanhamento do cliente
Objetivo: a rota GET /api/pedido/:numero responde 200 ou 404, e o cliente acompanha o pedido por ela.
Agora a API de status. Como o app roda no navegador e os dados estão em memória, crie uma camada de API simulada que se comporte como uma API HTTP de verdade:

- src/lib/api.ts com a função assíncrona getPedido(numero), que representa a rota GET /api/pedido/:numero. Ela devolve { status, body } com um atraso artificial de 300 ms para simular a rede.
- Pedido existente: status 200 e body com numero, itens (nome, quantidade, precoUnitario), total, localizacao, status, horario (criadoEm) e atualizadoEm.
- Pedido inexistente: status 404 e body { "erro": "Pedido não encontrado", "numero": <numero> }.
- Número inválido (ex: "abc"): status 400 e body { "erro": "Número de pedido inválido" }.
- Crie a página /api/pedido/:numero, que chama getPedido e mostra apenas o status code e o JSON formatado, para que a rota exista e possa ser aberta.
- Refaça a tela /pedido/:numero para consumir getPedido (e não ler o store diretamente). Ela mostra o status numa linha do tempo visual (recebido → em preparo → pronto → entregue) e consulta a API de novo a cada 5 segundos, para o cliente ver a mudança sem recarregar. Se vier 404, mostre "Não encontramos o pedido #X. Confira o número."
- Na tela inicial, adicione um botão "Acompanhar meu pedido" que pede o número e leva para /pedido/:numero.
Teste: abra o acompanhamento do #104, mude o status dele no painel e volte: a linha do tempo deve mudar sozinha em até 5 segundos.
Fase 5 — Tela de teste da API
Objetivo: o avaliador consegue testar 200 e 404 sem esforço.
Crie a tela /teste-api para testar a rota GET /api/pedido/:numero:

- Campo para digitar o número do pedido e botão "Consultar API".
- Mostre a requisição feita (ex: GET /api/pedido/102), o status code em destaque (verde para 200, vermelho para 404 e 400), o tempo de resposta em ms e o JSON retornado, formatado em fonte monoespaçada.
- Atalhos de um toque: "101 (entregue)", "102 (em preparo)", "103 (recebido)" e "999 (inexistente)".
- Ela deve chamar exatamente a mesma função getPedido usada no acompanhamento do cliente.
Teste: consulte 102 (deve dar 200), 999 (404), abc (400) e o número do pedido que você acabou de criar.
Fase 6A — Painel para dias de pico (opcionais)
Objetivo: cobrir três opcionais de uma vez — contador por status, filtro e histórico separado.
Melhorias no painel da barraca para dias de pico:

- No topo, contadores por status (ex: Recebidos 3 · Em preparo 2 · Prontos 1 · Entregues 8 · Cancelados 1). Tocar em um contador filtra a lista para aquele status; "Todos" volta à lista completa.
- Separe em duas abas: "Ativos" (ordem de chegada, do mais antigo ao mais recente) e "Histórico" (entregues e cancelados, do mais recente ao mais antigo).
- Destaque em laranja os pedidos ativos parados há mais de 15 minutos no mesmo status.
- Quando um pedido novo chegar, mostre por alguns segundos o aviso "Novo pedido #105 — Guarda-sol 9". Adicione um botão "Ativar som" para tocar um bipe curto a cada pedido novo (navegadores bloqueiam som automático sem um toque do usuário).
Teste: crie dois pedidos, filtre por "recebido", entregue um e confira que ele vai para Histórico.
Fase 6B — Melhorias para o cliente (opcionais)
Objetivo: estimativa de espera, cancelamento pelo cliente e aviso de pedido duplicado.
Melhorias para o cliente:

1. Estimativa de espera: na tela de acompanhamento, mostre "Previsão: ~X min", calculada como 5 min + 3 min por pedido ativo (recebido ou em preparo) criado antes deste. Esconda quando o status for pronto, entregue ou cancelado.
2. Cancelamento pelo cliente: botão "Cancelar pedido" visível por até 2 minutos depois da criação e só enquanto o status for "recebido", com contagem regressiva. Depois disso, mostre "Para cancelar, fale com o garçom".
3. Pedido duplicado: se o mesmo guarda-sol enviar outro pedido em menos de 2 minutos, não bloqueie (podem ser duas pessoas), mas pergunte antes: "O guarda-sol 15 já fez o pedido #104 há 1 min. Enviar outro mesmo assim?", com os botões "Enviar outro" e "Ver pedido #104".
Teste: faça dois pedidos seguidos no mesmo guarda-sol; cancele um dentro de 2 minutos; confira a previsão mudando quando um pedido à frente for entregue.
Fase 7 — Revisão mobile ("teste do sol")
Objetivo: deixar registrado no histórico que você revisou a experiência de uso real.
Faça uma revisão de usabilidade mobile em todas as telas do cliente, pensando em sol forte e mãos molhadas:
- Área de toque mínima de 48x48px em todos os botões, com pelo menos 8px entre eles
- Contraste mínimo WCAG AA (4.5:1) em todo o texto
- No máximo 3 toques do "Ver pedido" até o pedido enviado
- Campo do guarda-sol com teclado numérico (inputMode numeric)
- Estados de carregamento e de erro claros quando a API demorar ou falhar
Antes de mudar, liste o que não atende a esses critérios; depois corrija e me diga o que mudou.
Teste: abra o link publicado no seu celular, de preferência ao ar livre, e faça um pedido completo com uma mão só.
Fase 8 — Sincronização entre telas (escolha uma opção)
Objetivo: atacar a limitação "a memória é de um navegador só". Esta fase é opcional, mas responde a várias perguntas da avaliação.
Opção A (leve, 1 prompt): sincroniza abas do mesmo navegador e sobrevive ao recarregar. Não resolve celular + notebook.
Mantenha o store como fonte única, mas salve os pedidos no localStorage e escute o evento "storage", para que o painel aberto numa aba receba na hora os pedidos feitos no cardápio aberto em outra aba do mesmo navegador. Se o localStorage estiver vazio, carregue os 3 pedidos de exemplo. Adicione no painel um botão discreto "Restaurar dados de exemplo", que apaga tudo e volta aos pedidos 101, 102 e 103.
Opção B (robusta, mais trabalho): usa o Lovable Cloud (banco de dados) para que celular e painel conversem de verdade, com API HTTP real.
Quero sair dos dados em memória para uma versão persistente usando o Lovable Cloud:
- Crie a tabela pedidos com os mesmos campos do modelo atual; o número do pedido deve ser gerado pelo banco (sequência começando em 101), para nunca repetir.
- Insira os 3 pedidos de exemplo (101 entregue, 102 em preparo, 103 recebido).
- Crie uma função de backend que responda GET /pedido/:numero com status HTTP 200 e o JSON do pedido, ou 404 com { "erro": "Pedido não encontrado" }.
- Faça getPedido, o painel e o envio de pedido usarem o banco, e assine atualizações em tempo real no painel para que pedidos novos apareçam sem recarregar.
- Mantenha a página /api/pedido/:numero e a tela /teste-api funcionando, agora chamando a função de backend.
Se escolher a B, reveja a seção "Decisões a justificar": várias respostas mudam (os dados deixam de sumir ao recarregar). Faça a B só depois de tudo funcionando, para ter uma versão estável à qual voltar.
Fase 9 — Auditoria final antes de publicar
Objetivo: mostrar pensamento crítico e pegar falhas antes do avaliador.
Sem alterar nada ainda, revise o app inteiro contra este checklist e me diga, item por item, o que está atendido e o que não está:
1. Cardápio com pelo menos 8 itens em pelo menos 2 categorias, legível no celular
2. Pedido exige guarda-sol e gera número de confirmação
3. GET /api/pedido/:numero devolve 200 com número, itens, localização, status e horário, e 404 com mensagem clara para número inexistente
4. Acompanhamento do cliente consome a API
5. Painel lista ativos do mais antigo ao mais recente, mostra número, local, itens, horário e status, permite mudar status, e diferencia entregues e cancelados
6. Tela de teste da API mostra JSON e status code para pedidos existentes e inexistentes
7. Pedidos 101 (entregue), 102 (em preparo) e 103 (recebido) existem ao abrir o app
Corrija o que falhar em prompts separados, usando os modelos da próxima seção.
Prompts de correção
Todo prompt de correção segue a mesma estrutura: o que eu esperava, o que aconteceu, como reproduzir e o que não pode ser alterado. Abaixo, os problemas mais prováveis neste projeto.
Estrutura:
Esperado: ...
Aconteceu: ...
Para reproduzir: 1) ... 2) ... 3) ...
Não altere: ...
Pedido não aparece no painel
Esperado: um pedido enviado no cardápio aparece no fim da lista de ativos em /barraca.
Aconteceu: o pedido #104 aparece na confirmação, mas não no painel.
Para reproduzir: 1) Adicione 1 Água de coco 2) Envie com guarda-sol 9 3) Abra o painel pelo menu.
Verifique se o cardápio e o painel usam a mesma instância do pedidosStore. Não altere o visual das telas.
Pedidos somem ao trocar de tela
Esperado: ao navegar entre Cardápio e Painel pelo menu, os pedidos continuam lá.
Aconteceu: depois de navegar, só aparecem os pedidos de exemplo; o que eu criei sumiu.
Suspeito de que algum link recarrega a página inteira (ex: <a href>) em vez de usar o Link do React Router. Troque todos os links internos pela navegação do React Router.
API não devolve 404
Esperado: consultar o pedido 999 na tela de teste mostra status 404 em vermelho e { "erro": "Pedido não encontrado", "numero": 999 }.
Aconteceu: aparece status 200 com um objeto vazio (ou a tela fica em branco).
Corrija getPedido em src/lib/api.ts para devolver 404 quando o número não existir. Não altere o formato da resposta 200.
Painel fora de ordem
Esperado: pedidos ativos do mais antigo (topo) ao mais recente (fim), pela data de criação.
Aconteceu: o #104 aparece acima do #102.
Ordene os ativos por criadoEm crescente. A aba Histórico continua do mais recente ao mais antigo.
Um ajuste quebrou outra coisa
A última alteração (filtro por status) fez o botão "Marcar pronto" parar de funcionar. Desfaça apenas a mudança do filtro e mantenha o resto. Depois vamos implementar o filtro de outra forma, sem mexer nos botões de status.
Se o Lovable insistir no erro após duas tentativas, use o histórico de versões dele para voltar à última versão boa e tente uma abordagem diferente — e registre isso no log.
Checklist de testes antes de entregar
Rode este checklist no link publicado, numa janela anônima e no celular. Cada item corresponde a um critério de "Atende" ou de reprovação da rubrica.
Ao abrir o app
[ ] O link abre sem login, inclusive em janela anônima
[ ] Os pedidos 101 (entregue), 102 (em preparo) e 103 (recebido) aparecem no painel
Cliente
[ ] Cardápio com 11 itens em 3 categorias, legível no celular
[ ] Envio sem guarda-sol é bloqueado com mensagem clara
[ ] Envio com guarda-sol gera número de confirmação (104, 105…)
[ ] O acompanhamento mostra o status e muda sozinho quando o painel atualiza
Barraca
[ ] O pedido recém-criado aparece no fim da fila de ativos
[ ] Dá para avançar recebido → em preparo → pronto → entregue, e cancelar
[ ] Entregues e cancelados ficam visualmente distintos
API
[ ] /teste-api com 102 → status 200 e JSON com número, itens, localização, status e horário
[ ] /teste-api com 999 → status 404 e mensagem de erro em JSON
[ ] /teste-api com o pedido que você acabou de criar → status 200
[ ] Abrir /api/pedido/102 direto na barra de endereço mostra o JSON
Opcionais e entrega
[ ] Pelo menos um opcional funcionando (contador, filtro, histórico, previsão, cancelamento ou duplicado)
[ ] Histórico de prompts completo, em ordem, sem edição
Decisões a justificar
As respostas abaixo valem para a versão em memória (fases 1 a 7). Se fizer a Fase 8B, ajuste as respostas sobre recarregar e simultaneidade.
As 4 restrições do enunciado
Restrição
O que eu decidi
Limite que reconheço
Como seria em produção
Identificação do cliente
Guarda-sol obrigatório + nome opcional; o número do pedido é a chave única
O cliente pode digitar o guarda-sol errado
QR code em cada guarda-sol que já preenche o local
Pedidos simultâneos
Um store único; número gerado nele; pedidos sempre acrescentados, nunca sobrescritos
Só vale dentro de um navegador; dois celulares não compartilham memória
Banco de dados gerando o número (sequência) e transações
Estado dos dados
Em memória, com 3 pedidos de exemplo recarregados ao iniciar
Recarregar a página apaga os pedidos novos
Banco persistente (ex: Postgres via Lovable Cloud/Supabase), API real e backup
Experiência mobile
Fonte de 18px, botões de 48px, alto contraste, 3 toques para pedir, teclado numérico, sem imagens pesadas
Sem modo offline: se o 4G cair no envio, o pedido não sai
App instalável (PWA) com fila de envio e reenvio automático
Perguntas da avaliação complementar
Dois clientes no guarda-sol 15 ao mesmo tempo: o sistema distingue? Sim. Cada pedido tem número próprio, e o nome ou referência opcional ajuda o garçom na entrega. O aviso de duplicado (Fase 6B) pergunta, mas não bloqueia, porque duas pessoas podem dividir o guarda-sol.
O que acontece se a aplicação for recarregada? Os pedidos novos somem e voltam só os 3 de exemplo. Em produção, os pedidos ficariam num banco de dados, e o app só os leria e exibiria.
Como a barraca sabe que chegou pedido novo sem recarregar? No protótipo, o painel lê um store reativo, então atualiza na hora no mesmo navegador, com aviso visual e som. Em produção, usaria atualização em tempo real (websocket, como o Realtime do Supabase), com consulta periódica como reserva.
Por que 404 e não um objeto vazio? O status code é o contrato do HTTP: 200 diz "deu certo", 404 diz "isso não existe". Um objeto vazio com 200 obrigaria cada tela a adivinhar se é erro, e esconderia o problema de quem monitora a API. Com 404, o cliente mostra "pedido não encontrado" sem ambiguidade.
Se o cardápio mudar, como atualizar? Hoje ele está num arquivo separado (src/data/cardapio.ts), então mudar é editar um arquivo e publicar de novo. Em produção, seria uma tabela no banco com uma tela de administração para o dono mudar preço e marcar itens como "esgotado" na hora.
Funciona com 10 pedidos simultâneos? E com 100? Com 10 no mesmo navegador, sim: o JavaScript processa um evento por vez e a numeração é centralizada. Com pedidos de 10 ou 100 celulares diferentes, não, porque não há servidor compartilhado. Com 100, além do backend, o gargalo vira a cozinha: seria preciso filtrar e agrupar a fila, mostrar tempo de espera real e poder pausar novos pedidos.
Sábado com 200 clientes
Resposta honesta: com este protótipo, ainda não. Ele prova o fluxo, mas falta o que só aparece em operação real. Para virar "sim", eu mudaria nesta ordem:
1.  Backend compartilhado e tempo real — sem isso, o pedido do celular não chega ao balcão. É a condição número um.
2.  Login no painel — hoje qualquer pessoa que souber o endereço /barraca pode mudar ou cancelar pedidos.
3.  QR code por guarda-sol — elimina digitação e erro de local, e reduz o pedido a um toque a menos.
4.  Controle de fila — pausar pedidos quando a cozinha lotar, previsão de espera com base no tempo real de preparo, item "esgotado".
5.  Pagamento — Pix no pedido ou "pagar na entrega" sinalizado no card, para o garçom não perder tempo com troco e conferência.
6.  Tolerância a 4G ruim — fila local de envio e reenvio automático quando a conexão voltar.
O argumento central: o valor do sistema está na conexão entre os dois lados. O protótipo mostra essa conexão funcionando; o item 1 é o que a torna confiável fora de um único navegador.
````
