// Botão direito num card ou num projeto: "Jogar para o topo".
// A ordem dos cards é a própria ordem da lista `tasks` (a mesma que o arrastar muda).
// O projeto inteiro sobe por window.Projetos (organizador-projetos-ordem.js).
(()=>{
  const estilo=document.createElement('style');
  estilo.textContent=`.menu-card{position:fixed;z-index:1000;min-width:170px;padding:5px;background:#fff;border:1px solid #e6e1ea;border-radius:10px;box-shadow:0 8px 24px #2a1f3a26;font-size:13px}
.menu-card button{display:block;width:100%;padding:8px 10px;border:0;border-radius:7px;background:none;text-align:left;font:inherit;color:#2d2635;cursor:pointer}
.menu-card button:hover,.menu-card button:focus-visible{background:#f3eff7;outline:none}
.menu-card button:disabled{color:#aaa3b2;cursor:default;background:none}
.project-group-head[draggable="true"]{cursor:grab;user-select:none}
.project-group-head[draggable="true"]:active{cursor:grabbing}`;
  document.head.append(estilo);

  let menu=null;
  const fechar=()=>{menu?.remove();menu=null};

  // Card solto vai para o 1º lugar da lista. Card de projeto vai para o 1º lugar do
  // projeto (antes do 1º card dele), sem tirar o projeto do lugar.
  function onde(card){
    return card.projectId?tasks.findIndex(t=>t.projectId===card.projectId):0;
  }
  function cardNoTopo(id){
    const card=tasks.find(t=>t.id===id);
    return !card||tasks.indexOf(card)===onde(card);
  }
  function jogarParaOTopo(id){
    const card=tasks.find(t=>t.id===id);
    if(!card||cardNoTopo(id))return;
    tasks.splice(tasks.indexOf(card),1);
    tasks.splice(onde(card),0,card);
    save();render();
  }

  function opcao(texto,desligada,acao){
    const botao=document.createElement('button');botao.type='button';botao.setAttribute('role','menuitem');
    botao.textContent=texto;botao.disabled=desligada;
    botao.onclick=()=>{fechar();acao()};
    return botao;
  }

  document.addEventListener('contextmenu',e=>{
    // Em campo de texto o botão direito continua sendo o do navegador (copiar/colar).
    if(e.target.closest('input,textarea,[contenteditable="true"]'))return;
    const linha=e.target.closest('#list .row');
    const grupo=e.target.closest('#list .project-group[data-projeto]');
    if(!linha?.dataset.id&&!grupo)return;
    e.preventDefault();fechar();
    menu=document.createElement('div');menu.className='menu-card';menu.setAttribute('role','menu');
    if(linha?.dataset.id){
      const id=linha.dataset.id;
      menu.append(opcao(grupo?'⬆ Jogar card para o topo do projeto':'⬆ Jogar para o topo',cardNoTopo(id),()=>jogarParaOTopo(id)));
    }
    if(grupo&&window.Projetos){
      const pid=grupo.dataset.projeto;
      menu.append(opcao('⬆ Jogar projeto para o topo',Projetos.estaNoTopo(pid),()=>Projetos.paraOTopo(pid)));
    }
    document.body.append(menu);
    // Abre onde clicou, sem sair da tela.
    const r=menu.getBoundingClientRect();
    menu.style.left=Math.min(e.clientX,innerWidth-r.width-8)+'px';
    menu.style.top=Math.min(e.clientY,innerHeight-r.height-8)+'px';
    menu.querySelector('button:not(:disabled)')?.focus();
  });
  document.addEventListener('click',e=>{if(menu&&!menu.contains(e.target))fechar()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')fechar()});
  addEventListener('scroll',fechar,true);
  addEventListener('blur',fechar);
})();
