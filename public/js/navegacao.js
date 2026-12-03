// Navegação interna: troca de tela sem recarregar a página (mais rápido no 4G fraco).

let renderizar = () => {};

export function definirRenderizador(fn) {
  renderizar = fn;
}

export function navegar(url, { substituir = false } = {}) {
  history[substituir ? 'replaceState' : 'pushState'](null, '', url);
  renderizar(true);
}
