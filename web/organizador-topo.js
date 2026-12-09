// Botão direito num card: menu com "Jogar para o topo".
// A ordem dos cards é a própria ordem da lista `tasks` (a mesma que o arrastar muda),
// então o card vai para a 1ª posição dela: fica no topo da lista e, dentro do projeto,
// no topo do projeto.
(()=>{
  const estilo=document.createElement('style');
  estilo.textContent=`.menu-card{position:fixed;z-index:1000;min-width:170px;padding:5px;background:#fff;border:1px solid #e6e1ea;border-radius:10px;box-shadow:0 8px 24px #2a1f3a26;font-size:13px}
.menu-card button{display:block;width:100%;padding:8px 10px;border:0;border-radius:7px;background:none;text-align:left;font:inherit;color:#2d2635;cursor:pointer}
.menu-card button:hover,.menu-card button:focus-visible{background:#f3eff7;outline:none}
.menu-card button:disabled{color:#aaa3b2;cursor:default;background:none}`;
  document.head.append(estilo);

  let menu=null;
  const fechar=()=>{menu?.remove();menu=null};

  function jogarParaOTopo(id){
    const i=tasks.findIndex(t=>t.id===id);
    if(i<=0)return;
    const [card]=tasks.splice(i,1);
    tasks.unshift(card);
    save();render();
  }

  document.addEventListener('contextmenu',e=>{
    const linha=e.target.closest('#list .row');
    // Em campo de texto o botão direito continua sendo o do navegador (copiar/colar).
    if(!linha||!linha.dataset.id||e.target.closest('input,textarea,[contenteditable="true"]'))return;
    e.preventDefault();fechar();
    const id=linha.dataset.id;
    menu=document.createElement('div');menu.className='menu-card';menu.setAttribute('role','menu');
    const botao=document.createElement('button');botao.type='button';botao.setAttribute('role','menuitem');
    botao.textContent='⬆ Jogar para o topo';
    botao.disabled=tasks.findIndex(t=>t.id===id)===0;
    botao.onclick=()=>{fechar();jogarParaOTopo(id)};
    menu.append(botao);document.body.append(menu);
    // Abre onde clicou, sem sair da tela.
    const r=menu.getBoundingClientRect();
    menu.style.left=Math.min(e.clientX,innerWidth-r.width-8)+'px';
    menu.style.top=Math.min(e.clientY,innerHeight-r.height-8)+'px';
    botao.focus();
  });
  document.addEventListener('click',e=>{if(menu&&!menu.contains(e.target))fechar()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')fechar()});
  addEventListener('scroll',fechar,true);
  addEventListener('blur',fechar);
})();
