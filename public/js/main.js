import { definirRenderizador, navegar } from './navegacao.js';
import { telaCardapio } from './telas/cardapio.js';
import { telaAcompanhamento } from './telas/acompanhamento.js';
import { telaBarraca } from './telas/barraca.js';
import { telaTesteApi } from './telas/teste-api.js';
import { h } from './util.js';

const ROTAS = [
  { re: /^\/$/, tela: telaCardapio, nome: 'cardapio', titulo: 'Cardápio', menu: '/' },
  { re: /^\/pedido\/([^/]+)$/, tela: telaAcompanhamento, nome: 'pedido', titulo: 'Meu pedido', menu: null },
  { re: /^\/barraca$/, tela: telaBarraca, nome: 'barraca', titulo: 'Painel da barraca', menu: '/barraca' },
  { re: /^\/teste-api$/, tela: telaTesteApi, nome: 'teste-api', titulo: 'Teste da API', menu: '/teste-api' },
];

const main = document.getElementById('conteudo');
let desmontar = null;

function renderizar(veioDeNavegacao = false) {
  if (desmontar) {
    try { desmontar(); } catch (e) { console.error(e); }
    desmontar = null;
  }
  main.replaceChildren();

  const caminho = location.pathname.length > 1 ? location.pathname.replace(/\/+$/, '') : '/';
  const rota = ROTAS.find((r) => r.re.test(caminho));
  document.body.dataset.tela = rota?.nome ?? 'nao-encontrada';
  for (const a of document.querySelectorAll('.menu a')) {
    if (rota && a.getAttribute('href') === rota.menu) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }

  if (!rota) {
    document.title = 'Página não encontrada · Barraca do Sol';
    main.append(
      h('section', { class: 'vazio' },
        h('h1', null, 'Página não encontrada'),
        h('p', null, 'Este endereço não existe.'),
        h('a', { href: '/', 'data-link': '', class: 'btn btn-primario' }, 'Ir para o cardápio')),
    );
  } else {
    document.title = `${rota.titulo} · Barraca do Sol`;
    desmontar = rota.tela(main, caminho.match(rota.re), new URLSearchParams(location.search)) ?? null;
  }

  if (veioDeNavegacao) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}

definirRenderizador(renderizar);

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-link]');
  if (!link || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (link.getAttribute('href') !== location.pathname + location.search) navegar(link.getAttribute('href'));
});
window.addEventListener('popstate', () => renderizar(true));

renderizar();
