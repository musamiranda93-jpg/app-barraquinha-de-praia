# ☀️ Barraca do Sol — pedidos pelo celular na areia

**O problema em uma frase:** a barraca não tem falta de demanda, tem falta de organização. O cliente precisa pedir sem esperar o garçom, e a barraca precisa ver e ordenar os pedidos.

## Como rodar

Precisa só do [Node.js](https://nodejs.org) 20 ou mais novo. Não há dependências para instalar.

```bash
npm start          # http://localhost:3000 (só este computador)
npm run rede       # libera para o celular no mesmo Wi-Fi (mostra o endereço)
npm test           # 28 testes automáticos (regras do pedido + API)
npm run dev        # reinicia sozinho ao editar arquivos
```

| Tela | Endereço | Quem usa |
|---|---|---|
| Cardápio + fechar pedido | `/` | Cliente |
| Acompanhamento | `/pedido/:numero` | Cliente |
| Painel da barraca | `/barraca` | Garçom / balcão |
| Teste da API | `/teste-api` | Avaliador |
| API de status | `GET /api/pedido/:numero` | Telas e avaliador |

Para demonstrar: abra o cardápio no celular (`npm run rede`) e o painel no computador. O pedido feito no celular aparece no painel na hora, com aviso e bipe.

## Escolha de tecnologia

| Parte | Escolha | Por quê |
|---|---|---|
| Servidor e API | Node.js puro (módulo `http`), sem frameworks | A API responde HTTP de verdade (200/404/400), e todos os aparelhos compartilham os mesmos pedidos. Sem dependências, não há nada para instalar nem para atualizar |
| Telas | HTML, CSS e JavaScript puros (módulos ES) | Cerca de 15 KB compactados: abre rápido no 4G fraco da praia. Sem etapa de build |
| Tempo real | Server-Sent Events (`/api/eventos`) | O painel recebe cada pedido novo sem recarregar. É mais simples que WebSocket e reconecta sozinho. Consulta a cada 15 s como reserva |
| Testes | `node:test`, que já vem com o Node | Sem dependências |

## Estrutura

```
server.js              servidor: rotas da API, telas, tempo real, segurança
src/cardapio.js        cardápio (edite aqui para mudar preço ou item)
src/store.js           ÚNICA fonte de verdade dos pedidos + todas as regras
public/index.html      página única
public/css/app.css     visual (alto contraste, 18px, botões de 48px)
public/js/api.js       todas as chamadas à API (getPedido etc.)
public/js/telas/       cardápio, acompanhamento, painel, teste da API
test/                  testes do store e da API
```

**Arquitetura:** todas as telas leem e escrevem só pela API, e a API só pelo `store`. É essa conexão única que garante que o pedido feito no cardápio aparece no painel e no acompanhamento. O preço é sempre o do cardápio no servidor: um celular não consegue mandar um preço diferente.

## A API

`GET /api/pedido/102` → **200**
```json
{
  "numero": 102,
  "itens": [
    { "nome": "Batata frita", "quantidade": 1, "precoUnitario": 30 },
    { "nome": "Cerveja long neck", "quantidade": 2, "precoUnitario": 12 }
  ],
  "total": 54,
  "localizacao": "Guarda-sol 15",
  "nomeCliente": "João",
  "status": "em preparo",
  "horario": "2026-12-06T14:32:00-03:00",
  "atualizadoEm": "2026-12-06T14:40:00-03:00",
  "previsaoMinutos": 5,
  "cancelamentoRestanteSeg": 0
}
```
`GET /api/pedido/999` → **404** `{ "erro": "Pedido não encontrado", "numero": 999 }`
`GET /api/pedido/abc` → **400** `{ "erro": "Número de pedido inválido" }`

| Rota | O que faz |
|---|---|
| `GET /api/cardapio` | Cardápio por categoria |
| `GET /api/pedidos` | Todos os pedidos (painel) e a hora do servidor |
| `POST /api/pedidos` | Cria pedido: `{ itens: [{ id, quantidade }], guardaSol, nomeCliente?, forcar? }` → 201, 400 ou 409 (duplicado) |
| `POST /api/pedido/:n/status` | `{ status }`: só avança na ordem, cancela só de recebido/em preparo → 200, 400, 404 ou 409 |
| `POST /api/pedido/:n/cancelar` | Cancelamento pelo cliente: até 2 min e só enquanto "recebido" |
| `POST /api/restaurar` | Volta aos pedidos de exemplo 101, 102 e 103 |
| `GET /api/eventos` | Avisos em tempo real (Server-Sent Events) |

## O que o app faz

**Cliente:** cardápio com 11 itens em 3 categorias, com abas fixas e botões − e +. O rodapé mostra "Ver pedido (3 itens) · R$ 42,00". A gaveta tem o resumo editável, o guarda-sol (obrigatório, teclado numérico) e o nome ou referência (opcional), e a validação mostra uma mensagem clara. O envio gera o número sequencial (104, 105…). O acompanhamento tem linha do tempo, atualiza a cada 5 s, mostra a previsão de espera e permite cancelar em até 2 min, com contagem regressiva. Se o mesmo guarda-sol pede de novo em menos de 2 min, o app pergunta antes de enviar, mas não bloqueia, porque podem ser duas pessoas. O carrinho e o guarda-sol sobrevivem a recarregar a página.

**Barraca:** fila do mais antigo para o mais recente. O status avança com 1 toque (Começar preparo → Marcar pronto → Marcar entregue), e o cancelamento pede confirmação na própria tela. Os contadores por status também servem de filtro, e há abas Ativos e Histórico. Pedido parado há mais de 15 min fica laranja. Pedido novo dispara aviso, destaque e bipe opcional. Também dá para restaurar os dados de exemplo.

**Pensado para a praia:** fonte de 18px, alvos de toque de 48px, alto contraste, sem imagens (só emojis), no máximo 3 toques do "Ver pedido" até o envio, mensagens claras quando a internet cai ("Seu pedido ainda NÃO foi enviado") e pausa nas consultas quando o celular está com a tela apagada.

## Decisões e limites

| Restrição | O que decidi | Limite que reconheço | Como seria em produção |
|---|---|---|---|
| Identificação do cliente | Guarda-sol obrigatório + nome opcional; o número do pedido é a chave única | O cliente pode digitar o guarda-sol errado | QR code em cada guarda-sol que já preenche o local |
| Pedidos simultâneos | Store único no servidor; número gerado nele num passo único; pedidos só acrescentados | Um único processo de servidor | Banco de dados com sequência e transações |
| Estado dos dados | Na memória do servidor, compartilhada por todos os aparelhos, com 3 pedidos de exemplo | Reiniciar o servidor apaga os pedidos novos | Banco persistente (ex: PostgreSQL) com backup |
| Experiência mobile | 18px, 48px, alto contraste, 3 toques, teclado numérico, página leve | Sem modo offline: se o 4G cair no envio, o pedido não sai (e o app avisa) | App instalável (PWA) com fila de envio e reenvio automático |

**Dois clientes no guarda-sol 15 ao mesmo tempo?** Cada pedido tem número próprio, e o nome ou referência ajuda o garçom. O aviso de duplicado pergunta, mas não bloqueia.

**E se recarregar a página?** Nada se perde: os pedidos estão no servidor, e o carrinho fica guardado no navegador. Só reiniciar o servidor apaga os pedidos novos.

**Como a barraca sabe que chegou pedido sem recarregar?** Pelo tempo real (Server-Sent Events): aviso na tela, destaque no cartão e bipe opcional. A consulta a cada 15 s fica de reserva.

**Por que 404 e não um objeto vazio?** O status code é o contrato do HTTP: 200 diz "deu certo", 404 diz "não existe". Um objeto vazio com 200 obrigaria cada tela a adivinhar se houve erro.

**Se o cardápio mudar?** Basta editar `src/cardapio.js` e reiniciar. Em produção, seria uma tabela no banco com tela de administração, incluindo "esgotado".

**Funciona com 10 ou 100 pedidos simultâneos?** Sim. O Node processa um pedido por vez no store, e a numeração é centralizada, então não há número repetido. Com 100, o gargalo passa a ser a cozinha: seria preciso pausar novos pedidos e calcular a previsão pelo tempo real de preparo.

### Sábado com 200 clientes: o que falta, em ordem
1. **Login no painel.** Hoje quem souber o endereço `/barraca` pode mudar ou cancelar pedidos.
2. **Banco de dados persistente.** Reiniciar o servidor não pode apagar pedidos.
3. **QR code por guarda-sol**, para eliminar erro de digitação.
4. **Controle de fila**: pausar pedidos, previsão pelo tempo real de preparo, item "esgotado".
5. **Pagamento**: Pix no pedido ou "pagar na entrega" marcado no cartão.
6. **Tolerância a 4G ruim**: fila local de envio com reenvio automático.
