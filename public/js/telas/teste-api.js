// Tela de teste da API: chama a MESMA função getPedido usada no acompanhamento do cliente
// e mostra a requisição, o status code, o tempo de resposta e o JSON.

import { h, trocar, memoria } from '../util.js';
import { getPedido } from '../api.js';

const TEXTO_HTTP = { 200: 'OK', 400: 'Bad Request', 404: 'Not Found', 405: 'Method Not Allowed', 500: 'Internal Server Error', 503: 'Service Unavailable' };

export function telaTesteApi(main) {
  let vivo = true;
  const campo = h('input', { id: 'numero-api', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '12', placeholder: 'ex: 102' });
  const botao = h('button', { type: 'submit', class: 'btn btn-primario' }, 'Consultar API');
  const resultado = h('div', { class: 'resultado-api', 'aria-live': 'polite' },
    h('p', { class: 'dica' }, 'Digite um número ou toque num atalho para ver a resposta.'));

  async function consultar(valor) {
    campo.value = valor;
    const v = valor.trim();
    const caminho = `/api/pedido/${encodeURIComponent(v)}`;
    botao.disabled = true;
    trocar(resultado, h('p', { class: 'carregando' }, `Consultando GET ${caminho}…`));
    const r = await getPedido(v);
    if (!vivo) return;
    botao.disabled = false;
    const ok = r.status >= 200 && r.status < 300;
    trocar(resultado, 
      h('p', { class: 'requisicao' }, h('span', { class: 'metodo' }, 'GET'), ' ', h('code', null, caminho)),
      h('p', { class: 'linha-status' },
        h('span', { class: `codigo ${ok ? 'ok' : 'falha'}` }, r.status === 0 ? 'Sem resposta' : `${r.status} ${TEXTO_HTTP[r.status] ?? ''}`),
        h('span', { class: 'tempo' }, `${r.ms} ms`)),
      h('pre', { class: 'json', tabindex: '0', 'aria-label': 'JSON retornado pela API' }, JSON.stringify(r.body, null, 2)),
      h('p', null, h('a', { href: caminho, target: '_blank', rel: 'noopener' }, `Abrir ${caminho} direto no navegador ↗`)));
  }

  const ultimo = memoria.ler('ultimoPedido');
  const atalhos = [
    ['101', '101 (entregue)'],
    ['102', '102 (em preparo)'],
    ['103', '103 (recebido)'],
    ['999', '999 (inexistente)'],
    ['abc', 'abc (inválido)'],
    ...(ultimo ? [[String(ultimo), `${ultimo} (meu último pedido)`]] : []),
  ];

  main.append(
    h('div', { class: 'teste-api' },
      h('h1', null, 'Teste da API'),
      h('p', null, 'Rota: ', h('code', null, 'GET /api/pedido/:numero'),
        '. Devolve 200 com o pedido, 404 se o pedido não existe e 400 se o número é inválido.'),
      h('form', { class: 'form-api', onsubmit: (e) => { e.preventDefault(); consultar(campo.value); } },
        h('label', { for: 'numero-api' }, 'Número do pedido'),
        h('div', { class: 'linha-campo' }, campo, botao)),
      h('div', { class: 'atalhos', role: 'group', 'aria-label': 'Atalhos de teste' },
        atalhos.map(([valor, rotulo]) => h('button', { type: 'button', class: 'btn btn-secundario', onclick: () => consultar(valor) }, rotulo))),
      resultado,
      h('details', { class: 'outras-rotas' },
        h('summary', null, 'Outras rotas da API'),
        h('ul', null,
          h('li', null, h('code', null, 'GET /api/cardapio'), ' — cardápio por categoria'),
          h('li', null, h('code', null, 'GET /api/pedidos'), ' — todos os pedidos (painel)'),
          h('li', null, h('code', null, 'POST /api/pedidos'), ' — cria pedido: { itens: [{ id, quantidade }], guardaSol, nomeCliente? }'),
          h('li', null, h('code', null, 'POST /api/pedido/:numero/status'), ' — { status: "em preparo" | "pronto" | "entregue" | "cancelado" }'),
          h('li', null, h('code', null, 'POST /api/pedido/:numero/cancelar'), ' — cancelamento pelo cliente (até 2 min, só "recebido")'),
          h('li', null, h('code', null, 'GET /api/eventos'), ' — avisos em tempo real (Server-Sent Events)')))),
  );

  return () => { vivo = false; };
}
