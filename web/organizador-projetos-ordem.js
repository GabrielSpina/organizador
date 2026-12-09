// A ordem dos projetos na lista.
//
// Clicar, segurar e arrastar o CABEÇALHO do projeto leva o projeto inteiro (todos os cards
// dele) para outro lugar: antes ou depois de outro projeto, ou de um card solto. O botão
// direito no projeto tem "Jogar projeto para o topo" (organizador-topo.js chama
// window.Projetos.paraOTopo).
//
// Como a posição é guardada: o grupo de um projeto aparece onde está o 1º card dele na
// lista `tasks` (organizador-projetos.js). Por isso mover um projeto é mover os cards dele,
// juntos e na mesma ordem entre si, para o lugar novo em `tasks`. A lista
// "organizador.projetos-ordem.v1" (ids) é regravada para concordar com o que ficou na tela;
// projeto novo, ainda fora dela, mantém o lugar em que nasceu. Cada grupo ganha
// data-projeto (o id do projeto), que o organizador-meta-hj.js também usa.
(()=>{
  const ORDEM_KEY='organizador.projetos-ordem.v1';
  let ordem=[];
  try{const lida=JSON.parse(localStorage.getItem(ORDEM_KEY)||'[]');if(Array.isArray(lida))ordem=lida}catch{}
  const salvar=()=>localStorage.setItem(ORDEM_KEY,JSON.stringify(ordem));
  let arrastando=null;

  const lista=()=>document.querySelector('#list');
  // O que está solto no 1º nível da lista: projetos e cards sem projeto, na ordem da tela.
  const blocos=l=>[...l.querySelectorAll(':scope > .project-group[data-projeto], :scope > .row')]
    .map(el=>el.matches('.project-group')?{tipo:'projeto',id:el.dataset.projeto,el}:{tipo:'card',id:el.dataset.id,el});
  const limparMarcas=l=>l.querySelectorAll('.dragging,.drag-before,.drag-after').forEach(el=>el.classList.remove('dragging','drag-before','drag-after'));

  function marcarGrupos(l){
    l.querySelectorAll('.project-group').forEach(grupo=>{
      const row=grupo.querySelector('.row');
      const card=row&&tasks.find(t=>t.id===row.dataset.id);
      if(card?.projectId)grupo.dataset.projeto=card.projectId;
    });
  }

  // Põe os grupos na ordem salva, ocupando as mesmas posições que eles já tinham na lista.
  function ordenar(l){
    const grupos=[...l.querySelectorAll(':scope > .project-group[data-projeto]')];
    if(grupos.length<2)return;
    const posicao=id=>{const i=ordem.indexOf(id);return i<0?Infinity:i};
    const ordenados=[...grupos].sort((a,b)=>posicao(a.dataset.projeto)-posicao(b.dataset.projeto)||grupos.indexOf(a)-grupos.indexOf(b));
    const lugares=grupos.map(g=>{const marca=document.createComment('lugar');g.before(marca);return marca});
    lugares.forEach((marca,i)=>{marca.replaceWith(ordenados[i])});
  }

  // Leva o projeto `id` para antes (ou depois) do bloco `alvo` ({tipo,id}).
  function mover(id,alvo,depois){
    const l=lista();if(!l||!alvo||alvo.tipo==='projeto'&&alvo.id===id)return;
    // 1) a tela como vai ficar
    const tela=blocos(l).map(({tipo,id})=>({tipo,id}));
    const daqui=tela.findIndex(b=>b.tipo==='projeto'&&b.id===id);if(daqui<0)return;
    const [eu]=tela.splice(daqui,1);
    const ali=tela.findIndex(b=>b.tipo===alvo.tipo&&b.id===alvo.id);if(ali<0)return;
    tela.splice(ali+(depois?1:0),0,eu);
    // 2) `tasks` e a ordem dos projetos passam a ser a tela nova
    if(!seguirATela(tela))return;
    salvar();save();render();
  }

  // `tasks` passa a seguir a tela: bloco a bloco, cada projeto com todos os cards dele
  // juntos (na ordem entre si de antes). Cards que não aparecem hoje e não têm projeto
  // ficam logo depois do card que vinham seguindo. A ordem dos projetos também passa a ser
  // a da tela. Devolve true se mudou alguma coisa.
  function seguirATela(tela){
    const novo=[];
    for(const b of tela){
      if(b.tipo==='projeto'){for(const t of tasks)if(t.projectId===b.id&&!novo.includes(t))novo.push(t)}
      else{const c=tasks.find(t=>t.id===b.id);if(c&&!novo.includes(c))novo.push(c)}
    }
    let anterior=null;
    for(const t of tasks){
      if(!novo.includes(t))novo.splice(anterior?novo.indexOf(anterior)+1:0,0,t);
      anterior=t;
    }
    if(novo.length!==tasks.length)return false; // nunca perder card
    const naTela=tela.filter(b=>b.tipo==='projeto').map(b=>b.id);
    const ordemNova=[...naTela,...ordem.filter(p=>!naTela.includes(p))];
    const mudou=novo.some((t,i)=>t!==tasks[i])||ordemNova.join()!==ordem.join();
    tasks.splice(0,tasks.length,...novo);ordem=ordemNova;
    return mudou;
  }

  // Até 12/2026 a posição de um projeto vinha de duas fontes que podiam discordar (o 1º card
  // dele em `tasks` e a lista de ordem): arrastar um card mudava `tasks`, e a lista
  // reposicionava os projetos por cima. Ao desenhar, se discordam, `tasks` passa a seguir o
  // que está na tela (que não muda) — daí em diante as duas concordam.
  function alinhar(l){
    if(seguirATela(blocos(l).map(({tipo,id})=>({tipo,id})))){salvar();save()}
  }

  function paraOTopo(id){
    const l=lista();if(!l)return;
    const primeiro=blocos(l)[0];
    if(!primeiro||primeiro.tipo==='projeto'&&primeiro.id===id)return;
    mover(id,primeiro,false);
  }
  const estaNoTopo=id=>{const b=lista()&&blocos(lista())[0];return !!b&&b.tipo==='projeto'&&b.id===id};
  window.Projetos={paraOTopo,estaNoTopo};

  const ladoDoMouse=(el,e)=>{const c=el.getBoundingClientRect();return e.clientY>c.top+c.height/2};

  function prepararArraste(l){
    for(const bloco of blocos(l)){
      const el=bloco.el;
      if(bloco.tipo==='projeto'){
        const cabeca=el.querySelector('.project-group-head');
        if(cabeca&&!cabeca.draggable){
          // O cabeçalho inteiro arrasta (clicar, segurar e puxar); a alça ⋮⋮ fica só de sinal.
          const alca=document.createElement('span');
          alca.className='drag-handle project-drag-handle';alca.textContent='⋮⋮';
          cabeca.prepend(alca);
          cabeca.draggable=true;cabeca.title='Clique, segure e arraste para mover o projeto inteiro';
          cabeca.addEventListener('dragstart',e=>{
            arrastando=el.dataset.projeto;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',arrastando);
            try{e.dataTransfer.setDragImage(cabeca,20,16)}catch{}
            setTimeout(()=>el.classList.add('dragging'),0);e.stopPropagation();
          });
          cabeca.addEventListener('dragend',()=>{arrastando=null;limparMarcas(l)});
        }
      }
      // Projeto ou card solto: os dois recebem um projeto arrastado.
      el.addEventListener('dragover',e=>{
        if(!arrastando||bloco.tipo==='projeto'&&bloco.id===arrastando)return;
        e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='move';
        limparMarcas(l);l.querySelector(`.project-group[data-projeto="${arrastando}"]`)?.classList.add('dragging');
        el.classList.add(ladoDoMouse(el,e)?'drag-after':'drag-before');
      });
      el.addEventListener('drop',e=>{
        if(!arrastando||bloco.tipo==='projeto'&&bloco.id===arrastando)return;
        e.preventDefault();e.stopPropagation();
        const id=arrastando;arrastando=null;limparMarcas(l);
        mover(id,{tipo:bloco.tipo,id:bloco.id},ladoDoMouse(el,e));
      });
    }
  }

  const renderAntesDaOrdem=render;
  render=function(){
    renderAntesDaOrdem();
    const l=lista();if(!l)return;
    marcarGrupos(l);ordenar(l);alinhar(l);prepararArraste(l);
  };
  render();
})();
