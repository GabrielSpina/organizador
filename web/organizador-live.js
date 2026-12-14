(() => {
  const app = document.querySelector('.app');
  const main = document.querySelector('.main');
  const tab = document.querySelector('.side [data-view="live"]');
  if (!app || !main || !tab || document.querySelector('.live-page')) return;
  const shape = document.querySelector('[data-view="shape"]');
  if (shape && shape.nextElementSibling !== tab) shape.after(tab);

  const style = document.createElement('style');
  style.textContent = '.app.live-view .main > :not(.live-page){display:none!important}.live-page[hidden]{display:none}.live-page{display:grid;gap:16px}.live-tools{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.live-tools select{font:inherit;max-width:100%;padding:8px;border:1px solid #dfe6df;background:white;border-radius:8px}.live-section{display:grid;gap:10px}.live-section h2{font-size:17px;margin:0}.live-item h3{font-size:15px;margin:0}.live-item p{margin:8px 0;overflow-wrap:anywhere}.live-meta{color:#596a5e;font-size:12px}.live-links{display:flex;gap:12px;flex-wrap:wrap}.live-links a{color:#325b40;font-size:13px}.live-item{position:relative;padding-right:40px}.live-apagar{position:absolute;top:8px;right:8px;border:0;background:none;color:#596a5e;font-size:18px;line-height:1;cursor:pointer;padding:4px 8px;border-radius:6px}.live-apagar:hover{background:#eef2ee;color:#8a2b2b}.live-restaurar{font:inherit;font-size:13px;border:0;background:none;color:#325b40;text-decoration:underline;cursor:pointer;padding:0}.nav[data-view=live]:before{content:none}@media(max-width:800px){.nav[data-view=live]:before{content:"●";font-size:18px}}';
  document.head.append(style);

  const page = document.createElement('section');
  page.className = 'live-page';
  page.hidden = true;
  page.innerHTML = '<header><h1>Live</h1><p id="live-meta" class="muted"></p></header><div class="live-tools"><label for="live-filter">Exibir</label><select id="live-filter"><option value="">Todos os assuntos</option></select><button type="button" class="cancel" id="live-reload">Atualizar painel</button><button type="button" class="live-restaurar" id="live-restaurar" hidden></button></div><p id="live-state" role="status"></p><div class="live-section" id="live-list"></div>';
  main.append(page);
  const filter = page.querySelector('#live-filter');
  const state = page.querySelector('#live-state');
  const meta = page.querySelector('#live-meta');
  const list = page.querySelector('#live-list');
  const reload = page.querySelector('#live-reload');
  const restaurar = page.querySelector('#live-restaurar');
  let data = null;
  // Cards apagados: guardados na nuvem com o resto do Organizador (estado.json), pela
  // chave grupo|assunto, para sumirem também nas próximas revisões do mesmo assunto.
  const CHAVE_APAGADOS = 'organizador.live-apagados.v1';
  const idDo = item => item.grupo + '|' + item.assunto;
  function apagados() {
    try { const v = JSON.parse(localStorage.getItem(CHAVE_APAGADOS) || '{}'); return v && typeof v === 'object' ? v : {}; }
    catch { return {}; }
  }
  function gravarApagados(v) {
    if (Object.keys(v).length) localStorage.setItem(CHAVE_APAGADOS, JSON.stringify(v));
    else localStorage.removeItem(CHAVE_APAGADOS);
  }
  let loading = false;

  function node(tag, text = '', className = '') {
    const e = document.createElement(tag);
    e.textContent = text;
    if (className) e.className = className;
    return e;
  }
  function dataBR(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? value.split('-').reverse().join('/') : '';
  }
  function fonte(f) {
    if (!f || typeof f.rotulo !== 'string' || typeof f.url !== 'string') return null;
    try {
      const url = new URL(f.url);
      if (url.protocol !== 'https:' || !['outlook.office365.com', 'outlook.cloud.microsoft'].includes(url.hostname) || url.username || url.password) return null;
      const link = node('a', f.rotulo);
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      return link;
    } catch { return null; }
  }
  function desenhar() {
    list.replaceChildren();
    if (!data) return;
    const fora = apagados();
    const escondidos = data.itens.filter(x => fora[idDo(x)]).length;
    restaurar.hidden = !escondidos;
    restaurar.textContent = escondidos === 1 ? 'Mostrar 1 card apagado' : 'Mostrar ' + escondidos + ' cards apagados';
    const grupos = new Map();
    for (const item of data.itens) {
      if (fora[idDo(item)]) continue;
      if (filter.value && item.grupo !== filter.value) continue;
      if (!grupos.has(item.grupo)) grupos.set(item.grupo, []);
      grupos.get(item.grupo).push(item);
    }
    for (const [grupo, itens] of grupos) {
      const box = node('section', '', 'live-section');
      box.append(node('h2', grupo));
      for (const item of itens) {
        const card = node('article', '', 'card live-item');
        const apagar = node('button', '×', 'live-apagar');
        apagar.type = 'button';
        apagar.title = 'Apagar este card';
        apagar.setAttribute('aria-label', 'Apagar o card ' + item.assunto);
        apagar.onclick = () => {
          const v = apagados();
          v[idDo(item)] = new Date().toISOString().slice(0, 10);
          gravarApagados(v);
          desenhar();
        };
        card.append(apagar, node('h3', item.assunto), node('p', item.status));
        const dia = dataBR(item.prazo);
        const extra = [item.responsavel ? 'Com: ' + item.responsavel : '', dia ? 'Prazo indicado: ' + dia : ''].filter(Boolean);
        if (extra.length) card.append(node('p', extra.join(' · '), 'live-meta'));
        const links = node('div', '', 'live-links');
        for (const f of Array.isArray(item.fontes) ? item.fontes : []) {
          const link = fonte(f);
          if (link) links.append(link);
        }
        if (links.childElementCount) card.append(links);
        box.append(card);
      }
      list.append(box);
    }
    if (!grupos.size) list.append(node('p', 'Nenhum assunto nesta categoria.'));
  }
  async function carregar() {
    if (loading) return;
    if (!window.ORGANIZADOR?.nuvem) {
      meta.textContent = '';
      state.textContent = 'Entre com a chave de acesso já usada pelo Organizador para ver seu painel privado.';
      return;
    }
    loading = true;
    reload.disabled = true;
    state.textContent = 'Carregando painel privado…';
    try {
      const res = await fetch('/api/live-risco', {cache: 'no-store'});
      if (!res.ok) throw Error('Dados indisponíveis');
      const [snapshot] = await res.json();
      if (!snapshot || !Array.isArray(snapshot.itens)) {
        data = null;
        meta.textContent = '';
        state.textContent = 'Nenhuma revisão privada disponível ainda.';
      } else {
        snapshot.itens = snapshot.itens.filter(x => x && typeof x.grupo === 'string' && typeof x.assunto === 'string' && typeof x.status === 'string');
        data = snapshot;
        const escolhido = filter.value;
        filter.replaceChildren(new Option('Todos os assuntos', ''));
        for (const grupo of new Set(data.itens.map(x => x.grupo))) filter.add(new Option(grupo, grupo));
        if ([...filter.options].some(x => x.value === escolhido)) filter.value = escolhido;
        meta.textContent = [snapshot.titulo, dataBR(snapshot.data) && 'revisão de ' + dataBR(snapshot.data), snapshot.cobertura].filter(Boolean).join(' · ');
        state.textContent = '';
      }
      desenhar();
    } catch {
      state.textContent = data ? 'Não consegui atualizar. A última revisão carregada segue abaixo.' : 'Não consegui acessar o painel privado. Confira seu acesso ao Organizador e tente de novo.';
    } finally {
      loading = false;
      reload.disabled = false;
    }
  }
  filter.onchange = desenhar;
  restaurar.onclick = () => {
    if (!data) return;
    const v = apagados();
    for (const item of data.itens) delete v[idDo(item)];
    gravarApagados(v);
    desenhar();
  };
  reload.onclick = carregar;
  tab.onclick = () => { view = 'live'; nav(); render(); window.scrollTo({top: 0}); };
  tab.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tab.click(); }
  };
  const anterior = render;
  render = function () {
    anterior();
    const ativo = view === 'live';
    tab.setAttribute('aria-pressed', String(ativo));
    app.classList.toggle('live-view', ativo);
    page.hidden = !ativo;
    if (ativo && !data && !loading && !state.textContent) carregar();
  };
})();
