/* Dias de Marmita · lógica da V9 (antes ficava num <script> dentro do index.html). Carregado no fim do <body>, depois do HTML. */
/* ===================== CONFIGURAÇÃO =====================
   Os valores ficam em dados.js (o padrão) e no painel do dono (/admin), juntados em loja.js.
   Aqui só se dá nome a eles. Produto marcado como oculto no painel não aparece no site. */
const L = LOJA, visivel = p => p && !p.oculto && p.n;
const WHATSAPP = String(L.whatsapp||LOJA_PADRAO.whatsapp||"").replace(/\D/g,"");   // vazio no painel: usa o número padrão, para nenhum pedido sair sem destinatário
const EMPRESA = L.empresa;
/* faixas de desconto: só as que dão mais que a faixa anterior (mais marmitas nunca dá menos desconto), da maior para a menor */
const DESC_QTD = (()=>{let mx=0;return L.pagamento.descQtd.filter(f=>f[1]>0).sort((a,b)=>a[0]-b[0]||b[1]-a[1]).filter(f=>f[1]>mx&&(mx=f[1],true)).reverse()})();
const pct = v => String(Math.round(v*1000)/10).replace(".",",")+"%";   // 0.075 vira "7,5%"
const PAGAMENTOS = L.pagamento.formas.map(s=>String(s).replace(/[<>"]/g,""));
const ehPix = s => /^pix\b/i.test(s);   // "Pix", "PIX", "Pix (chave CNPJ)"...
const PIX = PAGAMENTOS.some(ehPix) ? +L.pagamento.pix||0 : 0;   // sem Pix entre as formas, sem desconto de Pix
const pctPix = pct(PIX);   // ex.: "3%" ou "2,5%"
const HORARIOS = L.entrega.horarios.map(s=>String(s).replace(/[<>"]/g,""));
const MAX_DIAS = L.entrega.maxDias||4;
const QMAX = L.limites.qmax||99;
const MAX_PEDIDO = L.limites.maxPedido||150;
const PEDIDO_MINIMO = +L.limites.pedidoMinimo||0;
const TAM = ["P","M","G"], GRAMAS = L.porcao.gramas, LEGUMES = L.porcao.legumes;
/* textos e fotos que vêm do painel: sem < e >, e foto só do site, enviada pelo painel ou https */
const txt = s => String(s??"").replace(/[<>]/g,"").trim();
const limpaProd = p => ({...p, n:txt(p.n), d:txt(p.d), prot:p.prot&&txt(p.prot), restr:(p.restr||[]).map(txt),
  itens:p.itens&&p.itens.map(txt), kcal:Object.fromEntries(Object.entries(p.kcal||{}).map(([k,v])=>[k,txt(v)]).filter(([,v])=>v)),
  img:typeof p.img==="string"&&/^(data:image\/[\w+.-]+;base64,[\w+/=]+|https:\/\/[^\s"'<>()]+|[\w\/-]+)$/.test(p.img)?p.img:null});
const COMBOS = L.combos.filter(visivel).map(limpaProd);
const PRATOS = L.pratos.filter(visivel).map(limpaProd).map(p=>({...p,preco:Object.fromEntries(Object.entries(p.preco).filter(([,v])=>v>0))}));   // só os tamanhos que o prato tem
const PRONTA = L.pronta.filter(visivel).map(limpaProd).sort((a,b)=>!!a.esgotado-!!b.esgotado);   // indisponível vai para o fim da lista
const PRECOS = L.monte.precos, KCAL = L.monte.kcal||{};   // KCAL: calorias de cada ingrediente (veja dados.js)
const noSite = x => x[x.length-1]!==true;   // item do Monte a sua oculto pelo dono termina com true
const CARBOS_TODOS = L.monte.carbos, CARBOS = CARBOS_TODOS.filter(noSite), PROTS = L.monte.prots.filter(noSite), EXTRAS = L.monte.extras.filter(noSite);
const CARBO_EXTRA = L.monte.carboExtra||0;   // preço do carbo extra (0 = não oferece)
const PROT_EXTRA = L.monte.protExtra||{};   // 50 g de proteína a mais, preço pelo tipo
const PROT_MAIS = 50;   // gramas da proteína a mais
const TAXA = L.entrega.taxa, TAXAS = L.entrega.taxas, RETIRADA = L.entrega.retirada, END_RETIRADA = L.entrega.endRetirada;   // taxa por entrega; cidades com taxa própria
/* ficha de cada combo ou prato: restrições, proteína e selo Mais pedido, como o dono marcou */
const FICHA = Object.fromEntries([...COMBOS,...PRATOS].filter(p=>p.top||p.restr?.length||p.prot).map(p=>[p.n,{restr:p.restr||[],prot:p.prot||"",top:!!p.top}]));
const EXEMPLO = new URLSearchParams(location.search).has("exemplo");   // ?exemplo no link mostra como fica preenchido
if(EXEMPLO)Object.assign(FICHA,{"Leve":{restr:["Low carb"],prot:"25 a 32 g"},"Energia":{prot:"28 a 35 g",top:true},"Os Preferidos do Chef":{prot:"26 a 34 g"},"Caseiro":{prot:"24 a 30 g"},"Omelete de frango":{prot:"18 g"},"Fricassê de frango":{prot:"30 g",top:true},"Escondidinho de carne moída":{restr:["Sem glúten"],prot:"27 g"}});
const PROVISORIO = L.provisorio;   // preços ainda não confirmados: mostram "a confirmar"
/* ============================================================================================== */

const $ = id => document.getElementById(id);
const aConfirmar=(tipo,t)=>!!((tipo==="prato"&&PROVISORIO.pratos)||(tipo==="pronta"&&PROVISORIO.pronta)||(t==="G"&&PROVISORIO.tamanhoG));
const tamanhoDe=it=>it.chave.split("|")[it.tipo==="monte"?1:2];
const brl = v => new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(v);
const foto = a => /^(data:|https?:)/.test(a)?a:`img/${a.includes("/")?a:(REAIS.has(a)?"cliente/":"comida/")+a}.webp`;   // foto enviada pelo painel já vem pronta
const ic = (n,c="icone") => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const des = n => `<svg class="des" aria-hidden="true"><use href="#d-${n}"/></svg>`;
const guarda = {get:k=>{try{return JSON.parse(localStorage.getItem("ddm."+k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem("ddm."+k,JSON.stringify(v))}catch(e){}}};

/* ---------- navegação ---------- */
const NOMES = {padroes:"Cardápio",personal:"Personalizadas",pronta:"Pronta entrega",sacola:"Sua sacola",ajustar:"Personalizar",enviado:"Pedido"};   // nome que aparece no topo
const TELAS = ["inicio","padroes","personal","pronta","sacola","ajustar","enviado"];
let tela = "inicio";const rolagem={};
if("scrollRestoration" in history)history.scrollRestoration="manual";
function ir(t, empilha=true){
  if(!TELAS.includes(t)||(t==="enviado"&&!guarda.get("enviado"))) t="inicio";
  if(t==="ajustar"&&!aj) t="padroes";
  rolagem[tela]=scrollY;tela=t;
  document.querySelectorAll(".tela").forEach(s=>s.classList.toggle("on",s.id===t));
  $("voltar").hidden = $("onde").hidden = t==="inicio";document.querySelector(".marca").hidden = t!=="inicio";$("onde").textContent=NOMES[t]||"";
  if(empilha && location.hash.slice(1)!==t) history.pushState({i:1},"","#"+t);
  window.scrollTo({top:empilha?0:(rolagem[t]||0)});
  if(t==="sacola") desenhaSacola();
  if(t==="ajustar") desenhaAjuste();
  if(t==="enviado") desenhaEnviado();
  barra();
  const h=document.querySelector(`#${t} h1`); if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-ir]");if(b){e.preventDefault();ir(b.dataset.ir)}});
/* aviso de privacidade */
{const em=[EMPRESA.cnpj&&`CNPJ ${EMPRESA.cnpj}`,EMPRESA.contato].filter(Boolean);if(em.length){$("privEmpresa").textContent=`Responsável pelos dados: ${[EMPRESA.nome,...em].join(" · ")}.`;$("privEmpresa").hidden=false;$("termosEmpresa").textContent=[EMPRESA.nome,...em].join(" · ")+".";$("termosEmpresa").hidden=false}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-priv]");if(!b)return;e.preventDefault();const d=$("priv");d._volta=b;d.showModal();d.querySelector(".dentro").scrollTop=0});
$("privFecha").onclick=()=>$("priv").close();
{const b=$("privApaga");if(b)b.onclick=()=>{$("priv").close();if($("conf").open)$("conf").close();$("apaga").onclick()}}
/* termos do pedido: abre por cima de outra folha (a conferência) e devolve o foco a quem abriu */
document.addEventListener("click",e=>{const b=e.target.closest("[data-termos]");if(!b)return;e.preventDefault();const d=$("termos");d._volta=b;d.showModal();d.querySelector(".dentro").scrollTop=0});
$("termosFecha").onclick=()=>$("termos").close();
$("termos").addEventListener("close",()=>$("termos")._volta?.focus({preventScroll:true}));
$("termos").addEventListener("click",e=>{if(e.target===$("termos"))$("termos").close()});
$("priv").addEventListener("close",()=>$("priv")._volta?.focus({preventScroll:true}));
$("priv").addEventListener("click",e=>{if(e.target===$("priv"))$("priv").close()});
$("voltar").onclick=()=>history.state?.i?history.back():ir("inicio");
$("abreSacola").onclick=()=>ir("sacola");
addEventListener("popstate",()=>{
  if(location.hash==="#conteudo")return;
  if($("termos").open){$("termos").close();history.pushState({i:1},"","#"+tela);return}
  if($("troca").open){$("troca").close();history.pushState({i:1},"","#ajustar");return}
  if($("conf").open){$("conf").close();history.pushState({i:1},"","#sacola");return}
  if($("priv").open){$("priv").close();history.pushState({i:1},"","#"+tela);return}
  if($("pix").open){if(!pixAberto.so)$("pixVolta").click();history.pushState({i:1},"","#"+tela);return}
  ir(location.hash.slice(1)||"inicio",false);
});
addEventListener("scroll",()=>$("topo").classList.toggle("rolou",scrollY>4),{passive:true});

/* números que rolam: só os algarismos que mudaram se mexem, e no fim volta a ser texto puro */
const calmo=matchMedia("(prefers-reduced-motion:reduce)");
function rolar(el,txt,antes=el.textContent,sobe){
  txt=String(txt);if(antes===txt){if(el.textContent!==txt)el.textContent=txt;return}
  el.textContent=txt;
  const t0=performance.now(),rapido=t0-(el._t||-1e4)<320;el._t=t0;
  if(rapido){el._vez=(el._vez||0)+1;return}
  if(calmo.matches||!/\d/.test(antes)||!/\d/.test(txt))return;
  const v=t=>+t.replace(/\D/g,""),d=(sobe??v(txt)>v(antes))?1:-1,a=antes.padStart(txt.length," ").slice(-txt.length);
  const vez=el._vez=(el._vez||0)+1;el.textContent="";let fim=0;
  [...txt].forEach((ch,i)=>{const x=document.createElement("span");x.className="rolando";x.textContent=ch;el.appendChild(x);
    if(ch!==a[i]&&/\d/.test(ch)){fim=1;x.animate([{transform:`translateY(${d*55}%)`,opacity:0},{transform:"none",opacity:1}],{duration:240,delay:(txt.length-1-i)*18,easing:"cubic-bezier(.23,1,.32,1)",fill:"backwards"})}});
  setTimeout(()=>{if(el._vez===vez)el.textContent=txt},fim?240+txt.length*18+40:0);
}
/* total que conta até o novo valor */
function contar(el,v){
  const de=el._v;el._v=v;cancelAnimationFrame(el._raf);
  if(de==null||de===v||calmo.matches||document.hidden){el.textContent=brl(v);return}
  const t0=performance.now(),ms=520;
  const q=t=>{const k=Math.max(0,Math.min(1,(t-t0)/ms)),e=1-Math.pow(1-k,3);el.textContent=brl(k<1?de+(v-de)*e:v);if(k<1)el._raf=requestAnimationFrame(q)};
  el._raf=requestAnimationFrame(q);
  el.animate([{scale:1},{scale:1.06},{scale:1}],{duration:ms,easing:"ease-out"});
}
/* o Bolota reage trocando de pose */
function pose(el,n,s){if(s)el.style.setProperty("--s",s);const u="img/bolota/v9/"+n+".webp";if(el.getAttribute("src")!==u)el.src=u;el.classList.remove("vai");void el.offsetWidth;el.classList.add("vai")}
let festaT;
function festa(p){const f=$("festa"),t=`${pct(p)} de desconto`;f.querySelector("p").innerHTML=`${t}<small>pela quantidade</small>`;f.classList.remove("on");void f.offsetWidth;f.classList.add("on");$("aviso").classList.remove("on");clearTimeout(festaT);festaT=setTimeout(()=>f.classList.remove("on"),2600);setTimeout(()=>$("fala").textContent="Você ganhou "+t,120)}
const nivel=()=>contas().faixa?.[1]||0;
/* abas acessíveis */
const abas=[...document.querySelectorAll('[role=tab]')];
function abaAtiva(b){b.parentElement.style.setProperty("--i",abas.indexOf(b));abas.forEach(x=>{const on=x===b;x.setAttribute("aria-selected",on);x.tabIndex=on?0:-1;$(x.getAttribute("aria-controls")).hidden=!on});$("tudoSem").hidden=b.id==="ab-doces"}   // a frase sem glúten e sem lactose fala das marmitas, não dos doces
abas.forEach((b,i)=>{b.onclick=()=>abaAtiva(b);b.onkeydown=e=>{const d=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;if(d){const n=abas[(i+d+abas.length)%abas.length];abaAtiva(n);n.focus()}}});

/* ---------- sacola ---------- */
const limpa=l=>(Array.isArray(l)?l:[]).filter(i=>i&&typeof i.chave==="string"&&typeof i.nome==="string"&&+i.q>0).map(i=>({...i,chave:i.chave.replace(/</g,""),nome:semTags(i.nome),det:semTags(String(i.det??"")),img:limpaProd({img:i.img}).img,q:Math.min(QMAX,Math.floor(+i.q)),marmitas:+i.marmitas||0}));
let sacola = limpa(guarda.get("sacola"));
/* nomes curtos usados nos combos e o item do Monte a sua a que correspondem */
const APELIDO={"file suino":"file mignon suino","arroz":"arroz branco","macarrao":"penne sem gluten","ragu":"carne de panela (ragu)","tilapia":"file de tilapia","suino barbecue":"file mignon suino","porquinho no barbecue":"file mignon suino","almondegas ao molho":"almondegas","carne moida":"patinho moido"};
const canon=n=>{const k=chaveNome(n);return APELIDO[k]||k};
const DESC=L.monte.desc||{},descDe=n=>DESC[canon(n)]||"";
const nomeCombo=n=>/^(os?|combo) /i.test(n)?n:"Combo "+n;
/* partes de cada marmita do combo: nome, tipo e o que já está pago */
const fim=t=>(t[0]||"").toUpperCase()+t.slice(1);
function partesDe(frase){
  if(!frase.includes(" com "))return [{n:frase,tipo:"acomp"}];   // sem "com" não dá para separar: mostra inteira, sem opção de troca
  const k=frase.indexOf(" com "),a=frase.slice(0,k),resto=frase.slice(k+5).split(" e ");
  return [{n:a,tipo:"carbo",base:CARBOS_TODOS.find(c=>c[0]===a)?.[2]||0},...resto.map(x=>/feijão/.test(x)?{n:fim(x),tipo:"acomp"}:{n:fim(x),tipo:"prot",cat:L.monte.prots.find(p=>canon(p[0])===canon(x))?.[2]||(/frango/.test(x)?"frango":/porquinho|suíno/.test(x)?"suino":/tilápia|peixe/.test(x)?"tilapia":"carne")})];
}
COMBOS.forEach(c=>c.partes=c.itens.map(partesDe));
/* mudanças viajam na chave do item: "0.1>Filé de tilápia;2.0-" = troca e retirada · "L-" = sem legumes nas cinco */
const leMods=t=>new Map((t||"").split(";").filter(Boolean).map(x=>{const g=x.match(/^(\d\.\d|L)(?:>(.+)|-)$/);return g?[g[1],g[2]||null]:[x,undefined]}));
const escreveMods=m=>[...m].sort((a,b)=>a[0]<b[0]?-1:1).map(([k,v])=>k+(v?">"+v:"-")).join(";");
function difere(p,t,novo){   // quanto a troca soma; trocar por algo mais barato não muda o preço
  if(p.tipo==="carbo"){const c=CARBOS.find(x=>x[0]===novo);return c?Math.max(0,c[2]-p.base):undefined}
  if(p.tipo==="prot"){const c=PROTS.find(x=>x[0]===novo),i=TAM.indexOf(t);return c?Math.max(0,PRECOS[c[2]][i]-PRECOS[p.cat][i]):undefined}
}
function precoCombo(c,t,mods){
  let v=c?.preco[t];if(v==null)return;
  for(const [k,n] of mods){if(k==="L")continue;const [a,b]=k.split("."),p=c.partes[a]?.[b];if(!p||n===undefined)return;if(n){const x=difere(p,t,n);if(x==null)return;v+=x}}
  return v;
}
function mudancas(chave){
  const [tp,n,,md]=chave.split("|");if(tp!=="combo"||!md)return [];
  const c=COMBOS.find(x=>x.n===n);if(!c)return [];
  const mods=leMods(md),geral=[];   // a mesma mudança nas cinco vira uma linha só
  if(mods.has("L")){geral.push("Nas 5 marmitas: sem legumes");mods.delete("L")}
  for(const tipo of ["carbo","prot"]){
    const ks=c.partes.map((ps,a)=>a+"."+ps.findIndex(p=>p.tipo===tipo)),v=mods.get(ks.find(k=>mods.has(k)));
    if(v!==undefined&&ks.every((k,a)=>mods.has(k)?mods.get(k)===v:v&&c.partes[a][k.split(".")[1]]?.n===v)){geral.push("Nas 5 marmitas: "+(v?v.toLowerCase():"sem "+(tipo==="carbo"?"carboidrato":"proteína")));ks.forEach(k=>mods.delete(k))}
  }
  return [...geral,...[...mods].map(([k,v])=>{const [a,b]=k.split("."),p=c.partes[a]?.[b];return p?`Marmita ${+a+1}: ${v?v+" no lugar de "+p.n.toLowerCase():"sem "+p.n.toLowerCase()}`:""})].filter(Boolean);
}
function precoAtual(i){
  const [tp,a,b,c,e,cx,fl]=i.chave.split("|");
  if(tp==="combo")return precoCombo(COMBOS.find(x=>x.n===a),b,leMods(c));
  if(tp==="prato")return PRATOS.find(x=>x.n===a)?.preco[b];
  if(tp==="pronta")return PRONTA.find(x=>x.n===a&&!x.esgotado)?.preco;
  const ca=CARBOS.find(x=>x[0]===b),pr=PROTS.find(x=>x[0]===c),ex=(e?e.split(","):[]).map(n=>EXTRAS.find(x=>x[0]===n));
  const extra=cx?(CARBO_EXTRA&&CARBOS.some(x=>x[0]===cx)?CARBO_EXTRA:undefined):0;   // carbo extra que saiu do cardápio tira o item
  const pe=/p/.test(fl||"")?(pr&&PROT_EXTRA[pr[2]])||undefined:0;
  return ca&&pr&&ex.every(Boolean)&&extra!=null&&pe!=null?PRECOS[pr[2]][TAM.indexOf(a)]+ca[2]+ex.reduce((t,x)=>t+x[1],0)+extra+pe:undefined;
}
const itemPronta=p=>({chave:"pronta|"+p.n,tipo:"pronta",nome:p.n,det:p.naoMarmita?"Unidade":"Pronta entrega",un:p.preco,q:1,marmitas:p.naoMarmita?0:1,img:p.img||null});
/* item guardado no celular com os dados do cardápio de agora; na pronta entrega, também se conta como marmita */
const atualiza=i=>{const p=i.tipo==="pronta"&&PRONTA.find(x=>"pronta|"+x.n===i.chave&&!x.esgotado);return p?{...itemPronta(p),q:i.q}:{...i,un:precoAtual(i)}};
const naSacolaAntes=sacola.length;
const precoMudou=sacola.some(i=>{const n=precoAtual(i);return n!=null&&i.un!=null&&Math.abs(n-i.un)>.004});   // o dono mudou o preço desde a última visita
sacola=sacola.map(atualiza).filter(i=>i.un!=null);   // preço sempre o do cardápio de agora
const saiuDaSacola=naSacolaAntes-sacola.length;   // itens que o dono tirou, escondeu ou renomeou desde a última visita
/* pedido já pago que a pessoa mexeu depois: lembra o valor, para não cobrar tudo de novo sem avisar */
const soltaEnviado=()=>{const e=guarda.get("enviado");if(e?.pix==="pago"&&e.total>0)guarda.set("jaPago",{total:e.total,em:Date.now()});guarda.set("enviado",null)};
const salvaSacola=()=>{guarda.set("sacola",sacola);soltaEnviado();guarda.set("pix",null)};   // mexeu na sacola depois de enviar: já é outro pedido
/* pedido enviado e sem mexer há mais de 12 horas: a sacola se esvazia, para o próximo pedido não sair somado a ele */
const venceu=()=>{const e=guarda.get("enviado");return !!e?.em&&Date.now()-e.em>432e5};
const fimPedido=()=>{sacola=[];salvaSacola();guarda.set("jaPago",null);["cupom","obs"].forEach(i=>{$(i).value="";guarda.set(i,"")})};

/* ---------- pedir de novo: guarda só os itens do último pedido, neste celular ---------- */
let ultimo=limpa(guarda.get("ultimo"));
const guardaUltimo=()=>{ultimo=sacola.map(i=>({...i}));guarda.set("ultimo",ultimo)};
function pintaDeNovo(){
  const tem=ultimo.filter(i=>precoAtual(i)!=null);
  document.querySelectorAll(".denovo").forEach(b=>{
    b.hidden=!tem.length||sacola.length>0;if(b.hidden)return;
    b.innerHTML=`<span class="fotos" aria-hidden="true">${tem.filter(i=>i.img).slice(0,3).map(i=>`<img src="${foto(i.img)}" width="44" height="44" alt="">`).join("")}</span><span class="tx"><b>Pedir de novo</b><span class="l"><span></span><i></i></span></span>${ic("avanca")}`;
    b.querySelector(".l span").textContent=tem[0].nome.replace(/^Combo /,"");b.querySelector(".l i").textContent=tem.length>1?`+ ${tem.length-1}`:"";
    b.onclick=pedeDeNovo;
  });
}
function pedeDeNovo(){
  const novos=ultimo.map(atualiza).filter(i=>i.un!=null),fora=ultimo.length-novos.length,mudou=novos.some(n=>n.un!==ultimo.find(u=>u.chave===n.chave).un);
  sacola=novos;salvaSacola();ir("sacola");
  if(fora)aviso(fora===1?"1 item não está mais disponível":`${fora} itens não estão mais disponíveis`,null,"alerta");
  else aviso(mudou?"Pedido montado, com preços atualizados":"Pedido montado");
}
const nMarm=()=>sacola.reduce((a,i)=>a+i.q*i.marmitas,0);
const nItens=()=>sacola.reduce((a,i)=>a+i.q,0);
const resumoQtd=()=>{const a=nMarm(),n=nItens(),o=sacola.reduce((s,i)=>s+(i.marmitas?0:i.q),0),it=q=>`${q} ${q===1?"item":"itens"}`;return a?`${a} marmita${a===1?"":"s"}${o?" + "+it(o):""}`:it(n)};
const soPronta=()=>sacola.length>0&&sacola.every(i=>i.tipo==="pronta");
let pag = PAGAMENTOS.includes(guarda.get("pag")) ? guarda.get("pag") : PAGAMENTOS.find(ehPix)||PAGAMENTOS[0];   // forma salva que o dono tirou não vale mais
const centavos=v=>Math.round((v+Number.EPSILON)*100)/100;   // cada valor mostrado já arredondado, para a conta fechar
function contas(){
  const sub=centavos(sacola.reduce((a,i)=>a+i.un*i.q,0)), n=nMarm();
  const faixa=DESC_QTD.find(([m])=>n>=m), dq=faixa?centavos(sub*faixa[1]):0;
  const dp=ehPix(pag)?centavos((sub-dq)*PIX):0;
  const tx=taxa(),itens=centavos(sub-dq-dp);   // o desconto do Pix vale só para os produtos, não para a taxa
  return {sub,n,faixa,dq,dp,tx,itens,total:centavos(itens+tx.v)};
}
const MSG_TETO=`Para mais de ${MAX_PEDIDO} marmitas, combine com a gente no WhatsApp`;
const cabeMarm=m=>m?Math.max(0,Math.floor((MAX_PEDIDO-nMarm())/m)):Infinity;   // quantos itens de m marmitas ainda cabem no pedido
function poe(it,calado){   // devolve quantos entraram (pode ser menos que it.q, ou 0, por causa dos tetos)
  const ig=sacola.find(x=>x.chave===it.chave),cabeItem=QMAX-(ig?ig.q:0),cabePed=cabeMarm(it.marmitas);
  const q=Math.min(it.q,cabeItem,cabePed);
  if(q<=0){aviso(cabeItem<=0?`Esse item já está no máximo de ${QMAX} na sacola`:MSG_TETO,null,"alerta");return 0}
  const antes=nivel();
  ig?ig.q+=q:sacola.push({...it,q});
  salvaSacola();barra();
  const b=$("nSacola");b.classList.remove("pula");void b.offsetWidth;b.classList.add("pula");setTimeout(()=>b.classList.remove("pula"),200);
  if(q<it.q){aviso(`Entraram só ${q}: ${cabeItem<=cabePed?`o máximo deste item é ${QMAX}`:`o pedido vai até ${MAX_PEDIDO} marmitas`}`,null,"alerta");return q}
  const t=q>1?`${q} marmitas adicionadas`:"Adicionado à sacola";
  if(nivel()>antes)festa(nivel());else if(calado){$("fala").textContent="";setTimeout(()=>$("fala").textContent=t,60)}else aviso(t);
  return q;
}
let avisoT;
function aviso(txt,desfaz,icone="ok"){
  $("aviso").querySelector("use").setAttribute("href","#i-"+icone);
  $("avisoTxt").textContent=txt;$("avisoBt").hidden=!desfaz;$("avisoBt").onclick=()=>{$("avisoBt").onclick=null;desfaz&&desfaz();$("aviso").classList.remove("on")};
  $("aviso").classList.add("on");clearTimeout(avisoT);avisoT=setTimeout(()=>$("aviso").classList.remove("on"),desfaz?5000:2200);
}

/* ---------- descrição do item: segurar o dedo, parar o mouse em cima ou tocar no "i" ---------- */
const dica=$("dica");let dicaDe=null,dicaT,dicaXY,comeClique=false;
function botaoDica(n){const b=document.createElement("button");b.type="button";b.className="info";b.dataset.dicaBt=canon(n);b.setAttribute("aria-label","Sobre "+n.toLowerCase());b.innerHTML="<span aria-hidden=\"true\">i</span>";return b}
function mostraDica(el,k){
  if(!DESC[k])return;dicaDe=el;dica.textContent=DESC[k];
  if(dica.showPopover){try{dica.hidePopover()}catch{}dica.showPopover()}   // por cima das folhas abertas
  dica.classList.add("on");
  const r=el.getBoundingClientRect(),w=dica.offsetWidth,h=dica.offsetHeight,cima=r.top-h-8;
  dica.style.left=Math.max(12,Math.min(document.documentElement.clientWidth-w-12,r.left+r.width/2-w/2))+"px";
  dica.style.top=(cima>=8?cima:Math.min(innerHeight-h-8,r.bottom+8))+"px";
}
function fechaDica(){clearTimeout(dicaT);if(!dicaDe)return;dicaDe=null;dica.classList.remove("on");try{dica.hidePopover?.()}catch{}}
document.addEventListener("pointerdown",e=>{
  comeClique=false;clearTimeout(dicaT);if(e.target.closest("[data-dica-bt]"))return;fechaDica();
  const el=e.target.closest("[data-dica]");if(!el||e.pointerType==="mouse")return;
  dicaXY=[e.clientX,e.clientY];dicaT=setTimeout(()=>{comeClique=true;mostraDica(el,el.dataset.dica)},450);
});
document.addEventListener("pointermove",e=>{if(e.pointerType!=="mouse"&&dicaXY&&Math.hypot(e.clientX-dicaXY[0],e.clientY-dicaXY[1])>10&&!comeClique)clearTimeout(dicaT)});
["pointerup","pointercancel"].forEach(t=>document.addEventListener(t,e=>{if(e.pointerType!=="mouse"&&!comeClique)clearTimeout(dicaT)}));
document.addEventListener("click",e=>{   // depois de segurar, soltar não escolhe o item
  if(comeClique){comeClique=false;e.preventDefault();e.stopPropagation();return}
  const b=e.target.closest("[data-dica-bt]");if(!b)return;e.preventDefault();
  if(dicaDe===b)fechaDica();else{mostraDica(b,b.dataset.dicaBt);$("fala").textContent="";setTimeout(()=>$("fala").textContent=dica.textContent,60)}
},true);
document.addEventListener("contextmenu",e=>{if(e.target.closest("[data-dica]")&&(comeClique||matchMedia("(hover:none)").matches))e.preventDefault()});
document.addEventListener("pointerover",e=>{if(e.pointerType!=="mouse")return;const el=e.target.closest("[data-dica]");if(!el||el===dicaDe||el.contains(e.relatedTarget))return;clearTimeout(dicaT);dicaT=setTimeout(()=>mostraDica(el,el.dataset.dica),600)});
document.addEventListener("pointerout",e=>{if(e.pointerType!=="mouse")return;const el=e.target.closest("[data-dica]");if(!el||el.contains(e.relatedTarget))return;clearTimeout(dicaT);if(dicaDe===el)fechaDica()});
addEventListener("scroll",fechaDica,{passive:true,capture:true});
addEventListener("keydown",e=>{if(e.key==="Escape"&&dicaDe){e.preventDefault();fechaDica()}},true);

/* ---------- seletor de tamanho reutilizável ---------- */
let uid=0;
function seletorTam(precos,padrao="M",aoMudar){
  const ts=precos?TAM.filter(t=>precos[t]!=null):TAM,g="t"+(uid++), box=document.createElement("div");box.className="tam";box.setAttribute("role","radiogroup");box.setAttribute("aria-label","Tamanho");box.style.setProperty("--i",ts.indexOf(padrao));box.style.setProperty("--n",ts.length);
  ts.forEach(t=>{const l=document.createElement("label");l.innerHTML=`<input type="radio" name="${g}" value="${t}" ${t===padrao?"checked":""}><span><b>${t}</b><span class="num">${precos?brl(precos[t]):GRAMAS[t]+" g"}</span></span>`;l.querySelector("input").onchange=()=>{box.style.setProperty("--i",ts.indexOf(t));aoMudar&&aoMudar(t)};box.appendChild(l)});
  return box;
}

/* ---------- combos e pratos ---------- */
function cartao(p,tipo,marmitas){
  const c=document.createElement("article");c.className="prod";
  const fx=FICHA[p.n]||{};c._restr=fx.restr||[];
  c.innerHTML=`${p.img?`<div class="foto"><img class="capa" src="${foto(p.img)}" width="840" height="504" loading="lazy" alt="">${fx.top?`<span class="selo">${des("estrela")}Mais pedido</span>`:""}</div>`:""}<header><h3>${p.n}</h3>${!p.img&&fx.top?`<span class="selo">${des("estrela")}Mais pedido</span>`:""}</header><p class="nutri" hidden></p>${p.itens?`${p.d?`<p class="desc">${p.d}</p>`:""}<ul>${p.itens.map((i,k)=>{const q=p.partes[k].find(x=>x.tipo==="prot"&&descDe(x.n));return `<li${q?` data-dica="${canon(q.n)}"`:""}><span>${i}</span></li>`}).join("")}</ul><p class="porcao num"></p>`:`<p class="desc">${p.d}</p>`}<p class="aviso-preco" hidden></p>`;
  const ts=TAM.filter(x=>p.preco[x]!=null),um=ts.length===1;
  let t=ts.includes("M")?"M":ts[0];const bt=document.createElement("button");bt.className="bt prim cheio";
  const av=c.querySelector(".aviso-preco"),nu=c.querySelector(".nutri"),po=c.querySelector(".porcao");
  const rot=()=>{bt.innerHTML=`Adicionar <span class="num">${brl(p.preco[t])}</span>`;av.hidden=t!=="G"||!PROVISORIO.tamanhoG||(tipo==="prato"&&PROVISORIO.pratos);av.textContent="Preço do tamanho G a confirmar";
    const kc=p.kcal?.[t],nut=[kc,fx.prot&&fx.prot+" de proteína"].filter(Boolean).join(" · ");
    nu.hidden=!nut;nu.innerHTML=nut;
    if(po)po.textContent=`Cada marmita ${t}: ${GRAMAS[t]} g de carbo, ${GRAMAS[t]} g de proteína e ${LEGUMES} g de legumes`};
  if(!um)c.appendChild(seletorTam(p.preco,t,x=>{t=x;bt.classList.remove("feito");rot()}));rot();
  let volta;bt.onclick=()=>{if(!poe({chave:`${tipo}|${p.n}|${t}`,tipo,nome:tipo==="combo"?nomeCombo(p.n):p.n,det:tipo==="combo"?`Tamanho ${t}, 5 marmitas`:um?"Tamanho único":`Tamanho ${t}`,un:p.preco[t],q:1,marmitas,img:p.img||null},true))return;bt.classList.add("feito");bt.innerHTML=ic("ok")+"Adicionado";clearTimeout(volta);volta=setTimeout(()=>{bt.classList.remove("feito");rot()},1400)};
  const pe=document.createElement("div");pe.className="duplo";pe.appendChild(bt);
  if(tipo==="combo"){const pz=document.createElement("button");pz.className="bt leve cheio";pz.innerHTML=ic("troca")+"Personalizar";pz.setAttribute("aria-label","Personalizar "+p.n);pz.onclick=()=>abreAjuste(p,t);pe.appendChild(pz)}
  c.appendChild(pe);return c;
}
COMBOS.forEach(p=>$("lCombos").appendChild(cartao(p,"combo",5)));
[...PRATOS].sort((a,b)=>!!b.img-!!a.img).forEach(p=>$("lPratos").appendChild(cartao(p,"prato",1)));
/* filtro por restrição: só aparece o que os sócios confirmaram */
document.querySelectorAll(".restr").forEach(f=>{
  const cs=[...f.nextElementSibling.children],nomes=["Sem lactose","Sem glúten","Vegetariano","Low carb"].filter(n=>cs.some(c=>c._restr.includes(n)));
  if(!nomes.length)return;f.hidden=false;
  ["Todos",...nomes].forEach((n,i)=>{const b=document.createElement("button");b.textContent=n;b.setAttribute("aria-pressed",!i);b.onclick=()=>{[...f.children].forEach(x=>x.setAttribute("aria-pressed",x===b));cs.forEach(c=>c.hidden=!!i&&!c._restr.includes(n))};f.appendChild(b)});
});
$("exemplo").hidden=!EXEMPLO;

/* ---------- personalizar combo ---------- */
let aj=null;   // {c,t,mods,chave}; chave existe quando a mudança é num combo que já está na sacola
function abreAjuste(c,t,chave){aj={c,t,mods:leMods(chave?.split("|")[3]),chave:chave||null};ir("ajustar")}
function desenhaAjuste(){
  $("ajSub").textContent=aj.c.n;
  $("ajTam").replaceChildren(seletorTam(Object.fromEntries(TAM.map(t=>[t,precoCombo(aj.c,t,aj.mods)])),aj.t,t=>{aj.t=t;pintaPartes();barra()}));
  $("ajSemLeg").checked=aj.mods.get("L")===null;pintaPartes();
}
$("ajLegG").textContent=`${LEGUMES} g em cada`;
$("ajSemLeg").onchange=e=>{e.target.checked?aj.mods.set("L",null):aj.mods.delete("L");barra()};
function pintaPartes(){
  const L=$("ajLista");L.innerHTML="";
  aj.c.partes.forEach((ps,a)=>{
    const s=document.createElement("section");s.className="marm";s.innerHTML=`<h2>Marmita ${a+1}</h2>`;
    ps.forEach((p,b)=>{const k=a+"."+b,mudou=aj.mods.has(k),v=aj.mods.get(k),x=document.createElement("button"),soma=v?difere(p,aj.t,v):0;
      x.className="parte"+(mudou?(v?" trocada":" fora"):"");x.dataset.k=k;
      x.innerHTML=`<span class="tx"><span class="nm">${v||p.n}</span>${p.tipo!=="acomp"&&v!==null?`<span class="g num"> · ${GRAMAS[aj.t]} g</span>`:""}${mudou?`<small>${v?"no lugar de "+p.n.toLowerCase()+(soma?", + "+brl(soma):""):"retirado"}</small>`:""}</span><span class="acao">${ic("troca")}Mudar</span>`;
      x.onclick=()=>abreTroca(a,b);s.appendChild(x)});
    L.appendChild(s)});
}
function abreTroca(a,b){
  const p=aj.c.partes[a][b],k=a+"."+b,atual=aj.mods.get(k);
  $("t-troca").textContent=p.n;$("trLead").textContent=`Marmita ${a+1}`;$("trTodas").checked=false;$("trTodasL").hidden=p.tipo==="acomp";
  $("trOrig").hidden=!aj.mods.has(k);$("trTira").hidden=atual===null;
  const aplica=v=>{   // undefined volta ao original, null tira, texto troca
    let negou=0;
    aj.c.partes.forEach((ps,i)=>ps.forEach((x,j)=>{
      if($("trTodas").checked?x.tipo!==p.tipo:(i!==a||j!==b))return;const q=i+"."+j;
      if(v===undefined||(v&&canon(v)===canon(x.n)))aj.mods.delete(q);
      else if(v===null&&ps.every((_,z)=>z===j||aj.mods.get(i+"."+z)===null))negou++;
      else aj.mods.set(q,v)}));
    $("troca").close();desenhaAjuste();barra();$("ajLista").querySelector(`[data-k="${k}"]`).focus({preventScroll:true});
    if(negou)aviso("A marmita precisa de um item",null,"alerta");
  };
  $("trTira").onclick=()=>aplica(null);$("trOrig").onclick=()=>aplica(undefined);
  const L=$("trLista");L.innerHTML="";
  const lista=p.tipo==="carbo"?CARBOS:p.tipo==="prot"?PROTS:[],igual=n=>canon(n)===canon(p.n);
  lista.filter(o=>!igual(o[0])).forEach(o=>{const d=difere(p,aj.t,o[0]),x=document.createElement("button");x.setAttribute("aria-pressed",atual===o[0]);if(descDe(o[0]))x.dataset.dica=canon(o[0]);x.innerHTML=`${o[1]?`<img src="${foto(o[1])}" width="44" height="44" loading="lazy" alt="">`:`<span class="sem-img" aria-hidden="true"></span>`}<span>${o[0]}</span><small class="num">${d?"+ "+brl(d):"mesmo preço"}</small>`;x.onclick=()=>aplica(o[0]);L.appendChild(x)});
  /* com "Aplicar nas 5 marmitas", o valor ao lado de cada opção soma as cinco */
  $("trTodas").onchange=()=>lista.filter(o=>!igual(o[0])).forEach((o,n)=>{let d=0;aj.c.partes.forEach((ps,i)=>ps.forEach((x,j)=>{if(($("trTodas").checked?x.tipo===p.tipo:i===a&&j===b)&&canon(o[0])!==canon(x.n))d+=difere(x,aj.t,o[0])||0}));L.children[n].querySelector("small").textContent=d?"+ "+brl(d):"mesmo preço"});
  $("troca").showModal();$("troca").querySelector(".dentro").scrollTop=0;
}
$("trFecha").onclick=()=>$("troca").close();
$("troca").addEventListener("click",e=>{if(e.target===$("troca"))$("troca").close()});
function salvaAjuste(){
  const {c,t,mods,chave}=aj,md=escreveMods(mods),nova=`combo|${c.n}|${t}${md?"|"+md:""}`;
  const it={chave:nova,tipo:"combo",nome:nomeCombo(c.n),det:`Tamanho ${t}, 5 marmitas`,un:precoCombo(c,t,mods),q:1,marmitas:5,img:c.img};
  const i=chave?sacola.findIndex(x=>x.chave===chave):-1;
  if(i>=0){it.q=sacola[i].q;const j=sacola.findIndex((x,z)=>z!==i&&x.chave===nova);if(j>=0){sacola[j].q=Math.min(QMAX,sacola[j].q+it.q);sacola.splice(i,1)}else sacola[i]=it;salvaSacola();aviso("Combo atualizado")}
  else poe(it);
  history.state?.i?history.back():ir(chave?"sacola":"padroes");
}

/* doce, bebida e salgado (naoMarmita) vão junto com qualquer pedido; marmita congelada é a pronta entrega de hoje */
PRONTA.forEach(p=>{
  const c=document.createElement("div");c.className="linha-prod";
  c.classList.add("com");c.innerHTML=`${p.img?`<img src="${foto(p.img)}" width="72" height="72" loading="lazy" alt="">`:`<span class="sem-foto" aria-hidden="true">${ic(p.naoMarmita?"doce":"raio")}</span>`}<h2>${p.n}</h2><p>${p.d}</p><span class="num">${p.esgotado?"Indisponível":brl(p.preco)}</span>`;
  if(p.esgotado){c.classList.add("fora");$("lPronta").appendChild(c);return}
  const bt=document.createElement("button");bt.setAttribute("aria-label","Adicionar "+p.n);bt.innerHTML=ic("mais");
  bt.onclick=()=>{if(!estado.aberto){aviso("A pronta entrega volta quando a loja abrir",null,"alerta");return}poe(itemPronta(p))};
  c.appendChild(bt);$("lPronta").appendChild(c);
});
/* docinhos na aba Doces fit do cardápio e dentro da sacola: um toque coloca no pedido, e o número mostra quantos já foram */
const DOCES=PRONTA.filter(p=>p.naoMarmita),TEM_DOCE=DOCES.some(p=>!p.esgotado);
function botaoDoce(p,desc){
  const b=document.createElement(p.esgotado?"div":"button");b.className="doce";if(p.esgotado)b.classList.add("fora");else b.type="button";
  b.innerHTML=`<span class="fig">${p.img?`<img src="${foto(p.img)}" width="120" height="120" loading="lazy" alt="">`:`<span class="sem-foto" aria-hidden="true">${ic("doce")}</span>`}${p.esgotado?"":`<i aria-hidden="true"></i>`}</span><span class="nm">${p.n}</span>${desc&&p.d?`<span class="ds" id="${desc}">${p.d}</span>`:""}<span class="num">${p.esgotado?"Indisponível":brl(p.preco)}</span>`;
  if(desc&&p.d&&!p.esgotado)b.setAttribute("aria-describedby",desc);
  return {p,b};
}
const BOTOES_DOCE=DOCES.flatMap((p,n)=>{
  if(p.esgotado){$("gDoces").appendChild(botaoDoce(p,"ds"+n).b);return []}   // indisponível só aparece no cardápio, sem botão
  const s=botaoDoce(p),c=botaoDoce(p,"ds"+n);
  s.b.onclick=()=>{const y=s.b.getBoundingClientRect().top;if(!poe(itemPronta(p),true))return;desenhaSacola();scrollBy({top:s.b.getBoundingClientRect().top-y,behavior:"instant"})};   // a lista cresce em cima: segura a tela no lugar
  c.b.onclick=()=>poe(itemPronta(p),true);
  $("lDoces").appendChild(s.b);$("gDoces").appendChild(c.b);return [s,c];
});
if(!DOCES.length){$("ab-doces").remove();abas.pop();$("pn-doces").remove();$("oQueTem").textContent="Combos, monte a sua ou\u00a0pratos."}   // sem doces no painel, some a aba
document.querySelector("#padroes .abas").style.setProperty("--n",abas.length);
function pintaDoces(){
  BOTOES_DOCE.forEach(({p,b})=>{const q=sacola.find(i=>i.chave==="pronta|"+p.n)?.q||0,i=b.querySelector("i");b.classList.toggle("tem",q>0);if(q)i.textContent=q;else i.innerHTML=ic("mais");b.setAttribute("aria-label",`Adicionar ${p.n}, ${brl(p.preco)}${q?`. ${q} na sacola`:""}`)});
}

/* ---------- monte a sua ---------- */
const m={tam:"M",carbo:null,prot:null,ext:new Set(),cxOn:false,cx:null,sl:false,pe:false,q:1};   // cx: carbo extra escolhido · sl: sem legumes · pe: proteína a mais
$("mTam").replaceWith(Object.assign(seletorTam(null,"M",t=>{m.tam=t;monte();reageTam()}),{id:"mTam"}));
const semFoto=`<span class="sem-img" aria-hidden="true"><svg class="des"><use href="#d-marmita"/></svg></span>`;   // opção sem foto no painel
function opcao(box,nome,valor,img,sub,aoEscolher){
  const w=document.createElement("div"),l=document.createElement("label");w.className="opc-w";l.className="opc";w.append(l);
  l.innerHTML=`<input type="radio" name="${box.id}" value="${valor}"><span class="cx">${img?`<img src="${foto(img)}" width="300" height="225" loading="lazy" alt="">`:semFoto}<b>${nome}</b><small class="num">${sub}</small></span><span class="ok" aria-hidden="true">${ic("ok")}</span>`;
  l.querySelector("input").onchange=aoEscolher;
  if(descDe(nome)){l.dataset.dica=canon(nome);w.append(botaoDica(nome))}
  box.appendChild(w);return w;
}
const carbSub=[],kcalOpc=(k,t)=>KCAL[k]>0?` · ${Math.round(KCAL[k]*GRAMAS[t]/100)} kcal`:"";   // calorias da opção no tamanho escolhido
CARBOS.forEach((c,i)=>{const l=opcao($("mCarbo"),c[0],i,c[1],"",()=>{m.carbo=c;monte("fCarbo");avanca()});carbSub.push([l.querySelector("small"),c])});
const protSub=[];
PROTS.forEach((p,i)=>{const l=opcao($("mProt"),p[0],i,p[1],"",()=>{m.prot=p;monte("fProt");reageProt();avanca()});protSub.push([l.querySelector("small"),p,l])});
[["Todas",null],["Frango",["frango"]],["Carne",["carne"]],["Suíno",["suino"]],["Peixe",["tilapia"]],["Vegetal",["vegetal"]]].filter(([,t])=>!t||PROTS.some(p=>t.includes(p[2]))).forEach(([n,tipos],i)=>{
  const b=document.createElement("button");b.textContent=n;b.setAttribute("aria-pressed",!i);
  b.onclick=()=>{$("mFiltro").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));protSub.forEach(([,p,l])=>l.hidden=!!tipos&&!tipos.includes(p[2]))};
  $("mFiltro").appendChild(b)});
/* extras, carbo extra (um só, o cliente escolhe qual) e sem legumes */
const extraBox=(nome,preco,aoMudar)=>{const l=document.createElement("label");l.className="extra";l.innerHTML=`<input type="checkbox"><span></span><small class="num">+ ${brl(preco)}</small>`;l.querySelector("span").textContent=nome;l.querySelector("input").onchange=aoMudar;$("mExt").appendChild(l);return l};
EXTRAS.forEach(e=>extraBox(e[0],e[1],ev=>{ev.target.checked?m.ext.add(e):m.ext.delete(e);monte()}));
const peLabel=Object.values(PROT_EXTRA).some(v=>v>0)?extraBox(`Proteína a mais (${PROT_MAIS} g)`,0,ev=>{m.pe=ev.target.checked;monte()}):null;
if(peLabel)peLabel.querySelector("input").id="mPeOn";
const cxLabel=CARBO_EXTRA?extraBox(`Carbo extra (${GRAMAS.P} g)`,CARBO_EXTRA,ev=>{m.cxOn=ev.target.checked;if(!m.cxOn)m.cx=null;pintaCx();monte();if(m.cxOn)$("mCxBox").scrollIntoView({block:"nearest",behavior:"smooth"})}):null;
if(cxLabel)cxLabel.querySelector("input").id="mCxOn";
$("h-ext").hidden=$("mExt").hidden=!EXTRAS.length&&!CARBO_EXTRA&&!peLabel;   // sem extras no painel, some a pergunta
function pintaCx(){
  $("mCxBox").hidden=!m.cxOn;$("e-cx").hidden=true;$("mCxBox").classList.remove("erro-box");
  if(m.cxOn)fichas($("mCx"),"cx",CARBOS.map(c=>c[0]),m.cx?.[0],v=>{m.cx=CARBOS.find(c=>c[0]===v);$("e-cx").hidden=true;$("mCxBox").classList.remove("erro-box");monte()});
}
$("mLegG").textContent=`${LEGUMES} g inclusos`;
const EXTRA_LEG=EXTRAS.find(e=>/legumes/i.test(e[0]));   // sem legumes e legumes a mais não combinam
$("mSemLeg").onchange=e=>{m.sl=e.target.checked;if(m.sl&&EXTRA_LEG)m.ext.delete(EXTRA_LEG);monte()};
if(descDe("Legumes"))$("h-leg").append(botaoDica("Legumes"));
const passos=[...document.querySelectorAll("#mPassos .passo")];let passo=0,volta3=false,avT;
const POSE_TAM={P:["apontando",.8],M:["joinha",.92],G:["forte",1.06]},POSE_PROT={frango:"joinha",carne:"forte",suino:"comendo",tilapia:"pulando",vegetal:"relaxado"};
const reageTam=()=>pose($("mBol"),...POSE_TAM[m.tam]),reageProt=()=>pose($("mBol"),POSE_PROT[m.prot[2]]);
function vaiPasso(n,foco=true){
  clearTimeout(avT);
  if(n>1&&!m.carbo){n=1;aviso("Escolha o carboidrato",null,"alerta")}else if(n>2&&!m.prot){n=2;aviso("Escolha a proteína",null,"alerta")}
  if(n===3)volta3=false;
  passo=n;passos.forEach((p,i)=>{p.hidden=i!==n;p.classList.toggle("on",i===n)});
  $("mVolta").hidden=n===0;$("mSegue").hidden=n===3;$("mSegue").textContent=volta3?"Pronto":"Continuar";
  $("mPassos").hidden=false;$("mFeito").hidden=true;etapas();
  if(foco){const h=passos[n].querySelector("h2");h.tabIndex=-1;h.focus({preventScroll:true});$("etapas").scrollIntoView({block:"start"})}
}
$("etapas").querySelectorAll("button").forEach((b,i)=>b.onclick=()=>vaiPasso(i));
$("mVolta").onclick=()=>vaiPasso(passo-1);$("mSegue").onclick=()=>vaiPasso(volta3?3:passo+1);
let toque=0;addEventListener("pointerup",()=>toque=Date.now());
/* avança sozinho só com o dedo: quem usa teclado segue pelo Continuar */
function avanca(){clearTimeout(avT);if(Date.now()-toque>800)return;const de=passo;avT=setTimeout(()=>{if(passo===de&&tela==="padroes")vaiPasso(volta3?3:passo+1)},420)}
function etapas(){
  const ok=[passo>0||!!m.carbo,!!m.carbo,!!m.prot,false],nomes=["Tamanho","Carboidrato","Proteína","Finalizar"];
  $("etapas").querySelectorAll("button").forEach((b,i)=>{b.classList.toggle("ok",ok[i]);i===passo?b.setAttribute("aria-current","step"):b.removeAttribute("aria-current");b.setAttribute("aria-label",nomes[i]+(ok[i]?", feito":""))});
  $("etapas").querySelector(".fio i").style.transform=`scaleX(${passo/3})`;
}
function unit(){return m.carbo&&m.prot?PRECOS[m.prot[2]][TAM.indexOf(m.tam)]+m.carbo[2]+[...m.ext].reduce((a,e)=>a+e[1],0)+(m.cxOn&&m.cx?CARBO_EXTRA:0)+(m.pe?PROT_EXTRA[m.prot[2]]||0:0):null}
function monte(chegou){
  protSub.forEach(([s,p])=>s.textContent=brl(PRECOS[p[2]][TAM.indexOf(m.tam)])+kcalOpc("p:"+p[0],m.tam));
  carbSub.forEach(([s,c])=>s.textContent=(c[2]?"+ "+brl(c[2]):"Incluso")+kcalOpc("c:"+c[0],m.tam));
  const pePreco=m.prot&&PROT_EXTRA[m.prot[2]]||0;if(!pePreco)m.pe=false;
  if(peLabel){peLabel.hidden=!pePreco;peLabel.querySelector("small").textContent="+ "+brl(pePreco);$("mPeOn").checked=m.pe}
  if(EXTRA_LEG){const x=$("mExt").children[EXTRAS.indexOf(EXTRA_LEG)].querySelector("input");x.checked=m.ext.has(EXTRA_LEG);x.disabled=m.sl}
  const u=unit();etapas();
  $("mNome").textContent=u?`${m.carbo[0]} com ${m.prot[0].toLowerCase()}`:"Sua marmita";
  const k=u&&kcalM(copiaM());
  $("mKcal").textContent=`${k?`Cerca de ${k} · `:""}Tamanho ${m.tam}, ${m.sl?"sem legumes":"legumes inclusos"}`+(aConfirmar("monte",m.tam)?" · preço do G a confirmar":"");
  rolar($("mValor"),u?brl(u*m.q):"—");
  $("fLeg").classList.toggle("tem",!m.sl);   // tirou os legumes: a divisória fica vazia
  [["fCarbo",m.carbo],["fProt",m.prot]].forEach(([id,x])=>{const e=$(id);e.style.backgroundImage=x?`url(${foto(x[1])})`:"";e.classList.toggle("tem",!!x);if(id===chegou){e.classList.remove("chega");void e.offsetWidth;e.classList.add("chega")}});
  rolar($("mQ"),m.q);$("mMenos").disabled=m.q<=1;
  $("mAdd").textContent=`Adicionar ${m.q>1?m.q+" ":""}à sacola`;
  const F=$("fMonte");F.innerHTML="";[["Tamanho",m.tam+", "+GRAMAS[m.tam]+" g"],["Carboidrato",m.carbo?.[0]],["Proteína",m.prot?.[0]]].forEach(([r,v],i)=>{const b=document.createElement("button");b.className="parte";b.innerHTML=`<span class="tx"><small>${r}</small>${v||"—"}</span><span class="acao">${ic("troca")}Trocar</span>`;b.onclick=()=>{volta3=true;vaiPasso(i)};F.appendChild(b)});
}
$("mMenos").onclick=()=>{if(m.q>1){m.q--;monte()}};
$("mMais").onclick=()=>{if(m.q<QMAX){m.q++;monte()}};
let ultimaM=null;
/* a marmita montada viaja na chave do item: monte|tamanho|carbo|proteína|extras|carbo extra|s (sem legumes) e p (proteína a mais) */
const copiaM=()=>({tam:m.tam,carbo:m.carbo[0],prot:m.prot[0],ext:[...m.ext].map(e=>e[0]),cx:m.cxOn&&m.cx?m.cx[0]:"",sl:m.sl,pe:m.pe});
const chaveM=x=>`monte|${x.tam}|${x.carbo}|${x.prot}|${x.ext.join(",")}${x.cx||x.sl||x.pe?`|${x.cx||""}|${x.sl?"s":""}${x.pe?"p":""}`:""}`;
const deChaveM=k=>{const [,tam,carbo,prot,e,cx,sl]=k.split("|");return {tam,carbo,prot,ext:e?e.split(","):[],cx:cx||"",sl:/s/.test(sl||""),pe:/p/.test(sl||"")}};
/* calorias da marmita montada: carbo e proteína pelo peso do tamanho (e a proteína a mais), extras e legumes pela porção.
   "" se falta o carbo ou a proteína; se falta só o resto, soma o que tem e diz o que ficou fora. Ex.: "480 kcal, sem contar os legumes" */
function kcalM(x){
  const v=k=>KCAL[k]>0?KCAL[k]:null,g=GRAMAS[x.tam]/100;
  if(!v("c:"+x.carbo)||!v("p:"+x.prot))return "";
  const cx=x.cx?v("c:"+x.cx):0,leg=x.sl?0:v("legumes"),ext=x.ext.map(n=>v("e:"+n));
  const soma=v("c:"+x.carbo)*g+v("p:"+x.prot)*g+(cx||0)*GRAMAS.P/100+(x.pe?v("p:"+x.prot)*PROT_MAIS/100:0)+(leg||0)+ext.reduce((a,b)=>a+(b||0),0);
  const fora=[leg==null&&"os legumes",ext.includes(null)&&"os extras",cx==null&&"o carbo extra"].filter(Boolean);
  return `${Math.round(soma/5)*5} kcal${fora.length?`, sem contar ${fora.join(" e ")}`:""}`;
}
function marca(){   // deixa as opções na tela iguais ao que está em m
  $("mTam").querySelector(`[value="${m.tam}"]`).checked=true;$("mTam").style.setProperty("--i",TAM.indexOf(m.tam));
  document.querySelectorAll("#mCarbo input").forEach((i,n)=>i.checked=CARBOS[n]===m.carbo);document.querySelectorAll("#mProt input").forEach((i,n)=>i.checked=PROTS[n]===m.prot);
  document.querySelectorAll("#mExt input:not(#mCxOn):not(#mPeOn)").forEach((i,n)=>i.checked=m.ext.has(EXTRAS[n]));if(cxLabel)$("mCxOn").checked=m.cxOn;pintaCx();
  $("mSemLeg").checked=m.sl;$("mFiltro").firstElementChild.click();
}
function carrega(x){
  const ca=CARBOS.find(c=>c[0]===x.carbo),pr=PROTS.find(p=>p[0]===x.prot),cx=x.cx?CARBOS.find(c=>c[0]===x.cx):null;
  if(!ca||!pr||!TAM.includes(x.tam)||(x.cx&&(!cx||!CARBO_EXTRA))){aviso("Esta marmita saiu do cardápio",null,"alerta");return}
  Object.assign(m,{tam:x.tam,carbo:ca,prot:pr,q:1,ext:new Set(EXTRAS.filter(e=>x.ext.includes(e[0]))),cxOn:!!cx,cx,sl:!!x.sl,pe:!!x.pe});marca();monte();
  $("mBol").style.setProperty("--s",POSE_TAM[m.tam][1]);vaiPasso(3);reageProt();
}
function zera(){Object.assign(m,{carbo:null,prot:null,ext:new Set(),cxOn:false,cx:null,sl:false,pe:false,q:1});volta3=false;marca();monte();vaiPasso(0);reageTam()}
$("mAdd").onclick=()=>{
  const u=unit();if(!u){vaiPasso(3);return}
  if(m.cxOn&&!m.cx){$("e-cx").hidden=false;$("mCxBox").classList.add("erro-box");$("mCxBox").scrollIntoView({block:"center",behavior:"smooth"});aviso("Escolha o carbo extra",null,"alerta");return}
  const x=copiaM();ultimaM=x;
  const kc=kcalM(x),det=[`Tamanho ${m.tam}`,m.sl?"sem legumes":"legumes",...x.ext.map(e=>e.toLowerCase()),x.pe&&`proteína a mais (${PROT_MAIS} g)`,x.cx&&"carbo extra: "+x.cx.toLowerCase(),kc&&`cerca de ${kc}`].filter(Boolean).join(", ");
  if(!poe({chave:chaveM(x),tipo:"monte",nome:`${m.carbo[0]} com ${m.prot[0].toLowerCase()}`,det,un:u,q:m.q,marmitas:1,img:m.prot[1]||null},true))return;
  $("mPassos").hidden=true;$("mFeito").hidden=false;pose($("mFeito").querySelector("img"),"comemorando");window.scrollTo({top:0});$("mFeito").querySelector("h2").focus({preventScroll:true});
};
$("mRepete").onclick=()=>carrega(ultimaM);$("mOutra").onclick=zera;
/* favoritas: só neste celular. Salva pela sacola; aparecem no Monte a sua para montar de novo */
let favs=(Array.isArray(guarda.get("favs"))?guarda.get("favs"):[]).filter(f=>f&&typeof f.nome==="string"&&Array.isArray(f.ext));
const salvaFavs=()=>{guarda.set("favs",favs);pintaFavs()};
const ehFav=chave=>favs.some(f=>chaveM(f)===chave);
function pintaFavs(){
  const U=$("favs").querySelector("ul");U.innerHTML="";$("favs").hidden=!favs.length;
  favs.forEach((f,i)=>{const pr=PROTS.find(p=>p[0]===f.prot),l=document.createElement("li"),a=document.createElement("button"),x=document.createElement("button");
    a.className="ab";if(pr?.[1]){const g=new Image(44,44);g.src=foto(pr[1]);g.alt="";a.append(g)}
    const s=document.createElement("span"),k=document.createElement("small");s.textContent=f.nome;k.textContent=`${f.tam}, ${f.prot}`;s.append(k);a.append(s);a.onclick=()=>carrega(f);
    x.className="tira";x.setAttribute("aria-label","Apagar favorita "+f.nome);x.innerHTML=ic("x");
    x.onclick=()=>{const t=favs.splice(i,1)[0];salvaFavs();aviso("Favorita apagada",()=>{favs.splice(i,0,t);salvaFavs()})};
    l.append(a,x);U.append(l)});
}
function favorita(it,box){   // formulário dentro do item da sacola: dá um nome e guarda
  if(box.querySelector(".fav-form")){box.querySelector(".fav-form input").focus();return}
  const fm=document.createElement("form");fm.className="fav-form";
  fm.innerHTML=`<label class="sr" for="fav-${box.dataset.i}">Nome da favorita</label><input class="ent" id="fav-${box.dataset.i}" maxlength="24" enterkeyhint="done" placeholder="Ex.: Meu almoço…"><button class="bt" type="submit">Salvar</button>`;
  fm.onsubmit=e=>{e.preventDefault();const n=fm.querySelector("input").value.trim();if(!n){fm.querySelector("input").focus();return}
    favs=[{nome:n,...deChaveM(it.chave)},...favs.filter(f=>f.nome.toLowerCase()!==n.toLowerCase()&&chaveM(f)!==it.chave)].slice(0,12);salvaFavs();desenhaSacola();aviso("Salva nas favoritas")};
  box.append(fm);fm.querySelector("input").focus();
}
pintaFavs();monte();vaiPasso(0,false);

/* ---------- personalizadas ---------- */
let pref="";
["Almoço","Jantar","Almoço e jantar"].forEach((r,i)=>{const l=document.createElement("label");l.className="ficha";l.innerHTML=`<input type="radio" name="pref" value="${r}"><span>${ic("ok")}${r}</span>`;l.querySelector("input").onchange=()=>pref=r;$("pRef").appendChild(l)});
$("pNome").value=guarda.get("nome")||"";
const valeP={pNome:v=>v.length>1,pQtd:v=>!v||(/^\d+$/.test(v)&&+v>=1)};   // nome obrigatório; quantidade opcional, mas se tiver é número inteiro a partir de 1
const marcaP=id=>{const ok=valeP[id]($(id).value.trim());$(id).setAttribute("aria-invalid",!ok);$("e-"+id).hidden=ok;return ok};
$("pQtd").addEventListener("input",()=>{const v=$("pQtd").value,n=v.replace(/\D/g,"");if(v!==n)$("pQtd").value=n});
["pQtd","pNome"].forEach(id=>["blur","input"].forEach(ev=>$(id).addEventListener(ev,()=>{if($(id).getAttribute("aria-invalid")==="true")marcaP(id)})));
$("fPersonal").onsubmit=e=>{
  e.preventDefault();
  const ruim=["pQtd","pNome"].filter(id=>!marcaP(id));
  if(ruim.length){const p=$(ruim[0]);p.focus();p.scrollIntoView({block:"center",behavior:"smooth"});return}
  const pq=$("pQtd").value.trim();if(pq)$("pQtd").value=String(+pq);
  guarda.set("nome",$("pNome").value.trim());if(!$("nome").value.trim())$("nome").value=$("pNome").value.trim();
  const txt=["Olá! Quero um orçamento de marmitas personalizadas.",`Quantidade: ${$("pQtd").value.trim()||"a combinar"}`,pref&&`Refeições: ${pref}`,$("pNao").value.trim()&&`Não como: ${$("pNao").value.trim()}`,$("pRest").value.trim()&&`Restrições: ${$("pRest").value.trim()}`,$("pNome").value.trim()&&`Nome: ${$("pNome").value.trim()}`,"Vou anexar minha dieta aqui."].filter(Boolean).join("\n");
  window.open(zap(txt),"_blank","noopener");
};
const zap=t=>`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;

/* ---------- fechamento ---------- */
function fichas(box,nome,valores,atual,aoMudar){
  box.innerHTML="";valores.forEach(v=>{const l=document.createElement("label");l.className="ficha";l.innerHTML=`<input type="radio" name="${nome}" value="${v}" ${v===atual?"checked":""}><span>${ic("ok")}${v}</span>`;l.querySelector("input").onchange=()=>aoMudar(v);box.appendChild(l)});
}
fichas($("pag"),"pag",PAGAMENTOS,pag,v=>{pag=v;guarda.set("pag",v);contasSacola();barra()});
const e0=guarda.get("entrega"),ent0=e0&&typeof e0==="object"?e0:{};
let hora=HORARIOS.includes(ent0.hora)?ent0.hora:HORARIOS[0];
/* modo "um": tudo num dia (dataSel). modo "varios": a pessoa escolhe os dias (dias) e o que vai em cada um (reparte[dia][chave] = quantos) */
const MODOS=["Num dia só","Em dias diferentes"];
let modo=ent0.modo==="varios"?"varios":"um",dias=[],reparte=ent0.reparte&&typeof ent0.reparte==="object"?ent0.reparte:{};
let retira=RETIRADA&&ent0.tipo==="retirada";   // retirada no local: sem taxa e sem endereço
const salvaEnt=()=>guarda.set("entrega",{hora,modo,tipo:retira?"retirada":"entrega",data:dataSel.getTime(),dias:dias.map(d=>+d),reparte});
const TIPOS_ENT=["Entrega","Retirada no local"];
if(RETIRADA)fichas($("tipoEnt"),"tipoEnt",TIPOS_ENT,TIPOS_ENT[retira?1:0],v=>{retira=v===TIPOS_ENT[1];salvaEnt();desenhaSacola();barra()});
function pintaTipo(){
  $("tipoBox").hidden=!RETIRADA;$("h-receber").textContent=RETIRADA?"Entrega ou retirada":"Entrega";
  $("retInfo").hidden=!retira;$("retInfo").textContent=`Sem taxa. Retire em: ${END_RETIRADA||"endereço combinado pelo WhatsApp"}.`;
  $("blocoEnd").hidden=retira;$("blocoHoje").querySelector("p").innerHTML=`<strong>${retira?"Retirada":"Entrega"} hoje.</strong> Combinamos o horário pelo WhatsApp.`;
}
/* taxa de cada entrega pela cidade do endereço; cidade fora da lista paga a taxa de Maringá e região */
const normal=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
function taxa(){
  if(retira||!sacola.length)return {v:0,un:0,n:0,lugar:"",certa:true};
  const semUF=s=>normal(s).replace(/([\s,\/-]+(pr|parana))+$/,"");   // "Sarandi - PR" vale como "Sarandi", nos dois lados
  const cid=$("cidade").value.replace(/[<>&"]/g,"").trim(),t=TAXAS.find(([c])=>semUF(c)===semUF(cid)),un=t?t[1]:TAXA,n=soPronta()?1:diasEntrega().length;
  return {v:centavos(un*n),un,n,lugar:t?t[0]:cid||"Maringá e região",certa:!!t||semUF(cid)==="maringa"};   // certa: a taxa desta cidade já está combinada
}
const linhaTaxa=tx=>retira?["Retirada no local","sem taxa"]:[`Taxa de entrega (${tx.lugar}${tx.n>1?`, ${tx.n} entregas`:""})`,tx.v?brl(tx.v):"grátis"];
fichas($("hora"),"hora",HORARIOS,hora,v=>{hora=v;salvaEnt()});
["cupom","obs"].forEach(id=>{$(id).value=guarda.get(id)||"";$(id).addEventListener("input",()=>guarda.set(id,$(id).value))});
fichas($("modo"),"modo",MODOS,MODOS[modo==="um"?0:1],v=>{modo=v===MODOS[0]?"um":"varios";if(modo==="varios"&&!dias.length){dias=[new Date(dataSel)];redistribui()}salvaEnt();desenhaEntrega()});
/* nome e endereço: CEP em destaque, o resto vem do ViaCEP */
const CAMPOS_END=["cep","rua","num","comp","bairro","cidade"];
const DADOS=["nome",...CAMPOS_END];
DADOS.forEach(id=>$(id).value=guarda.get(id)||"");
{const antigo=guarda.get("end");if(antigo){if(!$("rua").value){$("rua").value=antigo;guarda.set("rua",antigo)}guarda.set("end",null)}}  // endereço salvo pela versão de campo único
const soNum=s=>s.replace(/\D/g,"");
const fmtCep=s=>{const d=soNum(s).slice(0,8);return d.length>5?d.slice(0,5)+"-"+d.slice(5):d};
const endereco=()=>{const v=id=>$(id).value.trim();return `${v("rua")}, ${v("num")}${v("comp")?" - "+v("comp"):""} - ${v("bairro")}, ${v("cidade")}${v("cep")?" - CEP "+v("cep"):""}`};
let cepBusca=0,cepAnt=soNum($("cep").value);   // cepAnt: de qual CEP é o endereço que está na tela
const cepMsg=(t,busca)=>{$("cepMsg").textContent=t;$("cepMsg").closest(".cep-box").classList.toggle("busca",!!busca)};
async function buscaCep(cep){
  const id=++cepBusca,era=["rua","num","comp","bairro"].map(k=>[k,$(k).value]);cepMsg("Buscando o endereço…",true);
  try{
    const r=await fetch(`https://viacep.com.br/ws/${cep}/json/`,{signal:AbortSignal.timeout(8000)});
    const d=await r.json();if(id!==cepBusca)return;
    if(!r.ok||d.erro){cepMsg("Não achamos esse CEP. Confira ou preencha o endereço abaixo.");return}
    if(cepAnt&&cepAnt!==cep)era.forEach(([k,v])=>{if($(k).value===v){$(k).value="";guarda.set(k,"")}});   // mudou de endereço: o número antigo não vale (o que foi digitado durante a busca fica)
    cepAnt=cep;
    [["rua",d.logradouro],["bairro",d.bairro],["cidade",d.localidade]].forEach(([k,v])=>{if(v){$(k).value=v;guarda.set(k,v);$(k).removeAttribute("aria-invalid");$("e-"+k).hidden=true}});contasSacola();barra();
    cepMsg(d.logradouro?"Endereço encontrado. Confira e coloque o número.":"Achamos a cidade. Escreva a rua e o bairro.");
    const proximo=!d.logradouro?$("rua"):!$("num").value.trim()?$("num"):null;if(proximo)proximo.focus();
  }catch(e){if(id===cepBusca)cepMsg("Não deu para buscar o CEP agora. Preencha o endereço abaixo.")}
}
$("cep").addEventListener("input",()=>{
  const f=fmtCep($("cep").value);if(f!==$("cep").value)$("cep").value=f;
  const d=soNum(f);
  if(d.length===8)buscaCep(d);else{cepBusca++;cepMsg("Digite o CEP e a gente preenche o endereço.")}
});

/* calendário. "amanha" é o primeiro dia com entrega: amanhã, ou mais tarde por causa do horário de corte
   e dos dias sem entrega que o dono marcou no painel (loja.js) */
const JANELA=LOJA.entrega.janela||60;
let hoje=agoraLoja();hoje.setHours(0,0,0,0);
let amanha=primeiraEntrega();
let limite=new Date(hoje);limite.setDate(hoje.getDate()+JANELA);
const dataBoa=d=>d>=amanha&&d<=limite&&podeEntregar(d);
let dataSel=new Date(amanha), mesVis=new Date(amanha.getFullYear(),amanha.getMonth(),1);
if(ent0.data){const d=new Date(ent0.data);if(dataBoa(d)){dataSel=d;mesVis=new Date(d.getFullYear(),d.getMonth(),1)}}
dias=(Array.isArray(ent0.dias)?ent0.dias:[]).map(t=>new Date(+t)).filter(d=>!isNaN(d)&&dataBoa(d)).sort((a,b)=>a-b).slice(0,MAX_DIAS);
function renovaDatas(){
  const h=agoraLoja();h.setHours(0,0,0,0);const p=primeiraEntrega();if(+h===+hoje&&+p===+amanha)return false;
  hoje=h;amanha=p;limite=new Date(h);limite.setDate(h.getDate()+JANELA);
  const antes=dias.length;dias=dias.filter(dataBoa);const mudouDias=dias.length!==antes;if(mudouDias)redistribui();
  const mudouData=!dataBoa(dataSel);if(mudouData){dataSel=new Date(amanha);mesVis=new Date(amanha.getFullYear(),amanha.getMonth(),1)}
  if(mudouDias||mudouData)salvaEnt();
  return modo==="um"?mudouData:mudouDias;
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&renovaDatas()){if($("conf").open)$("conf").close();if(tela==="sacola")desenhaSacola()}});
const fmtMes=new Intl.DateTimeFormat("pt-BR",{month:"long",year:"numeric"});
const fmtLongo=new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"numeric",month:"long"});
const fmtCurto=new Intl.DateTimeFormat("pt-BR",{day:"2-digit",month:"2-digit"});
const mesmoDia=(a,b)=>a.toDateString()===b.toDateString();
/* entregas em dias diferentes: cada unidade de cada item da sacola vai num dia (um combo vai inteiro, com as 5 marmitas) */
const chaveDia=d=>String(+d);
const peso=i=>Math.max(1,i.marmitas);
const noDia=(d,c)=>(reparte[chaveDia(d)]||{})[c]||0;
const sobraDe=i=>i.q-dias.reduce((a,d)=>a+noDia(d,i.chave),0);
const cargaDia=d=>sacola.reduce((a,i)=>a+noDia(d,i.chave)*peso(i),0);
const maxDias=()=>Math.min(MAX_DIAS,nItens());
const diasEntrega=()=>modo==="varios"&&dias.length?dias:[dataSel];
function acerta(){   // tira dias desmarcados e itens que saíram; corta o que passou da quantidade da sacola
  const ks=dias.map(chaveDia),novo={};
  ks.forEach(k=>{novo[k]={};const r=reparte[k]||{};sacola.forEach(i=>{const v=Math.floor(+r[i.chave]||0);if(v>0)novo[k][i.chave]=v})});
  reparte=novo;
  sacola.forEach(i=>{let tot=ks.reduce((a,k)=>a+(reparte[k][i.chave]||0),0);
    for(let j=ks.length-1;j>=0&&tot>i.q;j--){const k=ks[j],v=reparte[k][i.chave]||0,t=Math.min(v,tot-i.q);if(v-t)reparte[k][i.chave]=v-t;else delete reparte[k][i.chave];tot-=t}});
}
function distribui(){   // o que está sem dia vai para o dia mais leve, começando pelos combos
  if(!dias.length)return;
  [...sacola].sort((a,b)=>peso(b)-peso(a)).forEach(i=>{let s=sobraDe(i);while(s-->0){const d=dias.reduce((m,x)=>cargaDia(x)<cargaDia(m)?x:m,dias[0]),k=chaveDia(d);reparte[k][i.chave]=(reparte[k][i.chave]||0)+1}});
}
function redistribui(){reparte={};acerta();distribui()}
function marcaDia(t){
  const d=new Date(t),i=dias.findIndex(x=>mesmoDia(x,d));
  if(i>=0)dias.splice(i,1);
  else{const mx=maxDias();if(dias.length>=mx){aviso(mx<MAX_DIAS?`Com ${nItens()} ${nItens()===1?"item":"itens"}, dá para receber em até ${mx} dias`:`Dá para escolher até ${MAX_DIAS} dias`,null,"alerta");return}dias.push(d);dias.sort((a,b)=>a-b)}
  redistribui();salvaEnt();desenhaEntrega();
}
function desenhaEntrega(){
  const ms=document.querySelectorAll("#modo input");ms[0].checked=modo==="um";ms[1].checked=modo==="varios";ms[1].parentElement.hidden=nItens()<2;
  desenhaCal();mostraDatas();desenhaReparte();if(sacola.length){contasSacola();barra()}   // a taxa muda com o número de entregas
}
function desenhaCal(){
  const C=$("cal"),ini=new Date(mesVis),fim=new Date(mesVis.getFullYear(),mesVis.getMonth()+1,0),varios=modo==="varios";
  const podeVoltar=mesVis>new Date(amanha.getFullYear(),amanha.getMonth(),1), podeIr=new Date(mesVis.getFullYear(),mesVis.getMonth()+1,1)<=limite;
  let h=`<div class="mes"><button type="button" id="calAnt" aria-label="Mês anterior" ${podeVoltar?"":"disabled"}>${ic("voltar")}</button><b aria-live="polite">${fmtMes.format(mesVis)}</b><button type="button" id="calProx" aria-label="Próximo mês" ${podeIr?"":"disabled"}>${ic("avanca")}</button></div><div class="sem" aria-hidden="true">${["D","S","T","Q","Q","S","S"].map(d=>`<span>${d}</span>`).join("")}</div><div class="dias">`;
  const d0=Math.max(1,hoje.getFullYear()===ini.getFullYear()&&hoje.getMonth()===ini.getMonth()?hoje.getDate()-hoje.getDay():1);   // semanas que já passaram não aparecem
  if(d0===1)for(let i=0;i<ini.getDay();i++)h+="<span></span>";
  for(let d=d0;d<=fim.getDate();d++){const dt=new Date(mesVis.getFullYear(),mesVis.getMonth(),d);const off=!dataBoa(dt);const sel=varios?dias.some(x=>mesmoDia(x,dt)):mesmoDia(dt,dataSel);
    h+=`<button type="button" data-d="${dt.getTime()}" aria-label="${fmtLongo.format(dt)}${off?", indisponível":""}" aria-pressed="${sel}" ${off?"disabled":""}>${d}</button>`}
  h+=`</div>${varios?"":`<div class="atalho"><button type="button" id="calAmanha">${Math.round((amanha-hoje)/864e5)===1?"Amanhã":"Primeiro dia livre"}</button></div>`}`;
  C.innerHTML=h;
  $("calAnt").onclick=()=>{mesVis.setMonth(mesVis.getMonth()-1);desenhaCal();($("calAnt").disabled?$("calProx"):$("calAnt")).focus({preventScroll:true})};
  $("calProx").onclick=()=>{mesVis.setMonth(mesVis.getMonth()+1);desenhaCal();($("calProx").disabled?$("calAnt"):$("calProx")).focus({preventScroll:true})};
  if(!varios)$("calAmanha").onclick=()=>{dataSel=new Date(amanha);salvaEnt();mesVis=new Date(amanha.getFullYear(),amanha.getMonth(),1);desenhaCal();mostraDatas()};
  C.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{const t=b.dataset.d;if(varios)marcaDia(+t);else{dataSel=new Date(+t);salvaEnt();desenhaCal();mostraDatas()}C.querySelector(`[data-d="${t}"]`)?.focus({preventScroll:true})});
}
function mostraDatas(){
  const mx=maxDias();
  $("datas").innerHTML=modo==="um"?`${retira?"Retirada":"Entrega"} em <b>${fmtLongo.format(dataSel)}</b>.`
    :!dias.length?`Toque nos dias em que quer receber, até ${mx}.`
    :dias.length===1?`Tudo em <b>${fmtLongo.format(dias[0])}</b>. Toque em mais dias para dividir, até ${mx}.`
    :`${dias.length} ${retira?"retiradas":"entregas"}. Escolha abaixo o que vai em cada dia.`;
}
function desenhaReparte(foco){
  const R=$("reparte"),mostra=modo==="varios"&&dias.length>1;R.hidden=!mostra;R.innerHTML="";if(!mostra)return;
  dias.forEach((d,n)=>{
    const k=chaveDia(d),box=document.createElement("section"),marm=sacola.reduce((a,i)=>a+noDia(d,i.chave)*i.marmitas,0),qi=sacola.reduce((a,i)=>a+noDia(d,i.chave),0);
    box.className="rep-dia";
    box.innerHTML=`<header><h3>${fmtLongo.format(d)}<small>${retira?"Retirada":"Entrega"} ${n+1} · ${marm?`${marm} marmita${marm===1?"":"s"}`:qi?`${qi} ${qi===1?"item":"itens"}`:"nada ainda"}</small></h3><button type="button" class="tira-dia" aria-label="Tirar a ${retira?"retirada":"entrega"} de ${fmtLongo.format(d)}">${ic("x")}</button></header><ul></ul>`;
    box.querySelector(".tira-dia").onclick=()=>marcaDia(+d);
    const U=box.querySelector("ul");
    sacola.forEach(i=>{
      const v=noDia(d,i.chave),li=document.createElement("li");if(!v)li.className="zero";
      li.innerHTML=`<span class="nm"></span><div class="qtd"><button type="button" aria-label="Menos ${i.nome} em ${fmtCurto.format(d)}" ${v?"":"disabled"}>${ic("menos")}</button><output class="num">${v}</output><button type="button" aria-label="Mais ${i.nome} em ${fmtCurto.format(d)}" ${v>=i.q?"disabled":""}>${ic("mais")}</button></div>`;
      const nm=li.querySelector(".nm"),sm=document.createElement("small");nm.textContent=i.nome;sm.textContent=`${i.det.split(",")[0]} · ${i.q} no pedido`;nm.append(sm);
      const [menos,mais]=li.querySelectorAll("button");
      menos.onclick=()=>{if(v-1)reparte[k][i.chave]=v-1;else delete reparte[k][i.chave];salvaEnt();desenhaReparte([n,i.chave,0])};
      mais.onclick=()=>{
        if(sobraDe(i)<=0){   // sem sobra: tira de outro dia, o que tiver mais desse item
          const de=dias.filter(x=>!mesmoDia(x,d)&&noDia(x,i.chave)>0).sort((a,b)=>noDia(b,i.chave)-noDia(a,i.chave))[0];if(!de)return;
          const kd=chaveDia(de);if(reparte[kd][i.chave]>1)reparte[kd][i.chave]--;else delete reparte[kd][i.chave];
        }
        reparte[k][i.chave]=v+1;salvaEnt();desenhaReparte([n,i.chave,1])};
      U.append(li)});
    R.append(box)});
  const falta=sacola.filter(i=>sobraDe(i)>0),vazios=dias.filter(d=>!sacola.some(i=>noDia(d,i.chave)>0)),s=document.createElement("p");
  s.id="sobra";s.className="sobra"+(falta.length||vazios.length?"":" ok");
  s.textContent=falta.length?`Falta escolher o dia de: ${falta.map(i=>`${sobraDe(i)}× ${i.nome}`).join(", ")}.`
    :vazios.length?`${vazios.map(d=>fmtLongo.format(d)).join(" e ")} ${vazios.length===1?"está":"estão"} sem nada. Coloque algo ou tire o dia.`
    :"Tudo certo: cada item já tem dia de entrega.";
  R.append(s);$("fala").textContent="";setTimeout(()=>$("fala").textContent=s.textContent,60);
  if(foco){const [n,c,b]=foco,li=R.querySelectorAll(".rep-dia")[n]?.querySelectorAll("li")[sacola.findIndex(i=>i.chave===c)],bs=li?.querySelectorAll("button");if(bs)(bs[b].disabled?bs[1-b]:bs[b]).focus({preventScroll:true})}
}
function entregaOk(){
  if(soPronta())return true;
  if(modo==="um"){if(dataBoa(dataSel))return true;aviso("Não há dia de entrega livre agora. Fale com a gente no WhatsApp",null,"alerta");return false}
  const msg=!dias.length?"Escolha os dias de entrega no calendário"
    :dias.length>1&&(sacola.some(i=>sobraDe(i)>0)||dias.some(d=>!sacola.some(i=>noDia(d,i.chave)>0)))?"Confira o que vai em cada entrega":"";
  if(!msg)return true;
  aviso(msg,null,"alerta");const alvo=dias.length>1?$("sobra"):$("cal");if(dias.length>1)alvo.classList.add("erro-box");alvo.scrollIntoView({block:"center",behavior:"smooth"});
  return false;
}
function linhaEntrega(){
  const E=retira?"Retirada":"Entrega";
  if(soPronta())return `${E}: hoje (pronta entrega)`;
  const ds=diasEntrega();
  if(ds.length===1)return `${E}: ${fmtLongo.format(ds[0])}, ${hora}`;
  return [`${E}s (${hora}):`,...ds.map(d=>`• ${fmtLongo.format(d)}: ${sacola.filter(i=>noDia(d,i.chave)).map(i=>`${noDia(d,i.chave)}× ${i.nome} (${i.det.split(",")[0]})`).join("; ")}`)].join("\n");
}

const giraItem=(i,d)=>{const it=sacola[i],L=$("itens").children[i];rolar(L.querySelector("output"),it.q,String(it.q-d));rolar(L.querySelector(".vl"),brl(it.un*it.q),brl(it.un*(it.q-d)))};
const foca=(i,k)=>{const b=$("itens").children[i].querySelectorAll(".qtd button");(b[k].disabled?b[1]:b[k]).focus({preventScroll:true})};
function desenhaSacola(){
  renovaDatas();
  const vazia=!sacola.length;$("sacolaVazia").hidden=!vazia;$("sacolaCheia").hidden=vazia;
  if(vazia)return;
  pintaFechado();
  const I=$("itens");I.innerHTML="";
  sacola.forEach((it,idx)=>{
    const d=document.createElement("div");d.className="it";
    d.innerHTML=`${it.img?`<img class="mini" src="${foto(it.img)}" width="56" height="56" alt="">`:`<span class="mini sem" aria-hidden="true">${it.tipo==="pronta"?ic(it.marmitas===0?"doce":"raio"):it.det==="Tamanho único"?des("marmita"):`<b>${it.chave.split("|")[2]}</b>`}</span>`}<span class="nm">${it.nome}</span><span class="vl num">${brl(it.un*it.q)}</span><span class="dt">${it.det}${aConfirmar(it.tipo,tamanhoDe(it))?` <small class="aviso-preco">preço a confirmar</small>`:""}</span>${mudancas(it.chave).length?`<ul class="muda">${mudancas(it.chave).map(x=>`<li>${x}</li>`).join("")}</ul>`:""}<div class="acoes"><div class="qtd"><button aria-label="Diminuir ${it.nome}" ${it.q<=1?"disabled":""}>${ic("menos")}</button><output class="num">${it.q}</output><button aria-label="Aumentar ${it.nome}">${ic("mais")}</button></div>${it.tipo==="monte"?(ehFav(it.chave)?`<span class="remover fav-ok">${ic("ok")}Favorita</span>`:`<button class="remover rep fav">Favoritar</button>`):it.tipo==="combo"?`<button class="remover rep">Mudar</button>`:""}<button class="remover tirar">Remover</button></div>`;
    d.dataset.i=idx;const rep=d.querySelector(".rep");if(rep)rep.onclick=()=>{if(it.tipo==="monte")return favorita(it,d);const [,n,t]=it.chave.split("|");abreAjuste(COMBOS.find(c=>c.n===n),t,it.chave)};
    const [menos,mais]=d.querySelectorAll(".qtd button");
    menos.onclick=()=>{if(it.q>1){it.q--;salvaSacola();desenhaSacola();barra();foca(idx,0);giraItem(idx,-1)}};
    const noTeto=it.q>=QMAX||cabeMarm(it.marmitas)<1;mais.setAttribute("aria-disabled",noTeto);mais.classList.toggle("teto",noTeto);
    mais.onclick=()=>{if(it.q>=QMAX){aviso(`O máximo deste item é ${QMAX}`,null,"alerta");return}if(cabeMarm(it.marmitas)<1){aviso(MSG_TETO,null,"alerta");return}const nv=nivel();it.q++;if(nivel()>nv)festa(nivel());salvaSacola();desenhaSacola();barra();foca(idx,1);giraItem(idx,1)};
    d.querySelector(".tirar").onclick=()=>{const tirado=sacola.splice(idx,1)[0];salvaSacola();desenhaSacola();barra();aviso("Item removido",()=>{const j=sacola.find(x=>x.chave===tirado.chave);if(j)j.q=Math.min(QMAX,j.q+tirado.q);else sacola.splice(idx,0,tirado);salvaSacola();desenhaSacola();barra()})};
    I.appendChild(d);
  });
  const c=contas(),prox=[...DESC_QTD].reverse().find(([n])=>c.n<n),falta=prox&&prox[0]-c.n;
  $("prog").innerHTML=des("desc")+`<p>${prox?`Falta${falta>1?"m":""} <b class="num">${falta}</b> ${falta>1?"marmitas":"marmita"} para ganhar ${pct(prox[1])}`:`Você tem o desconto máximo de ${pct(DESC_QTD[0]?.[1]||0)}`}</p>`;
  $("prog").hidden=c.n===0||!DESC_QTD.length;
  pintaTipo();const sp=soPronta();$("blocoEntrega").hidden=sp;$("avisoMisto").hidden=sp||!sacola.some(i=>i.tipo==="pronta"&&i.marmitas);
  if(nItens()<2)modo="um";
  if(dias.length>maxDias()){dias=dias.slice(0,maxDias());redistribui()}
  acerta();distribui();salvaEnt();
  desenhaEntrega();contasSacola();
}
function contasSacola(){
  const c=contas();
  $("contas").innerHTML=`<div><span>Subtotal</span><span>${brl(c.sub)}</span></div>${c.dq?`<div class="dsc"><span>Desconto de ${pct(c.faixa[1])} (${c.n} marmitas)</span><span>−&nbsp;${brl(c.dq)}</span></div>`:""}${c.dp?`<div class="dsc"><span>Pix, ${pctPix} a menos</span><span>−&nbsp;${brl(c.dp)}</span></div>`:""}<div class="ent-taxa"><span>${linhaTaxa(c.tx)[0]}</span><span>${linhaTaxa(c.tx)[1]}</span></div><div class="tot"><span>Total</span><span><span class="sr">${brl(c.total)}</span><span aria-hidden="true" id="totV" style="display:inline-block"></span></span></div>`;
  const tv=$("totV");tv._v=contasSacola.v;contar(tv,c.total);contasSacola.v=c.total;$("apaga").hidden=!temDados();
  const falta=PEDIDO_MINIMO?centavos(PEDIDO_MINIMO-c.sub):0;$("avMin").hidden=!(falta>0&&c.sub>0);
  if(falta>0)$("avMin").textContent=`O pedido mínimo é de ${brl(PEDIDO_MINIMO)}. Faltam ${brl(falta)}.`;
}

/* apagar dados pessoais deste celular (a sacola fica), com desfazer */
const PESSOAIS=[...DADOS,"obs"];
const temDados=()=>PESSOAIS.some(i=>guarda.get(i))||ultimo.length>0||favs.length>0||!!guarda.get("enviado");
$("apaga").onclick=()=>{
  const antes={campos:Object.fromEntries(PESSOAIS.map(i=>[i,guarda.get(i)||""])),ultimo,favs,enviado:guarda.get("enviado"),pNome:$("pNome").value};
  PESSOAIS.forEach(i=>{$(i).value="";guarda.set(i,"")});cepBusca++;cepMsg("Digite o CEP e a gente preenche o endereço.");$("pNome").value="";
  ultimo=[];guarda.set("ultimo",[]);favs=[];salvaFavs();guarda.set("enviado",null);guarda.set("jaPago",null);guarda.set("pix",null);pintaDeNovo();$("apaga").hidden=true;
  aviso("Dados apagados",()=>{
    PESSOAIS.forEach(i=>{$(i).value=antes.campos[i];guarda.set(i,antes.campos[i])});$("pNome").value=antes.pNome;
    ultimo=antes.ultimo;guarda.set("ultimo",ultimo);favs=antes.favs;salvaFavs();guarda.set("enviado",antes.enviado);pintaDeNovo();$("apaga").hidden=false;
  });
};
/* conferência: diz do que são feitas as marmitas, sem misturar itens e marmitas */
function composicao(){
  const soma=f=>sacola.filter(f).reduce((a,i)=>a+i.q,0),cb=soma(i=>i.marmitas>1),av=soma(i=>i.marmitas===1),dc=soma(i=>i.marmitas===0),n=nMarm();
  const pl=(q,s,p)=>`${q} ${q===1?s:p}`;
  const partes=[cb&&pl(cb,"combo","combos"),av&&pl(av,cb?"marmita avulsa":"marmita",cb?"marmitas avulsas":"marmitas"),dc&&(cb||av?pl(dc,"outro item","outros itens"):pl(dc,"item","itens"))].filter(Boolean);
  const txt=partes.length>1?partes.slice(0,-1).join(", ")+" e "+partes.at(-1):partes[0]||"";
  return cb?`${txt} (${pl(n,"marmita","marmitas")})`:txt;
}
/* validação e envio */
const VALIDA=["nome","cep","rua","num","bairro","cidade"];  // complemento é opcional; CEP pode ficar vazio, mas se tiver, precisa dos 8 números
const vale=id=>{const v=$(id).value.trim();return id==="cep"?(!v||soNum(v).length===8):id==="num"?(/\d/.test(v)||/^s\/?n\.?$/i.test(v)):v.length>1};   // número precisa ter algum dígito, ou ser s/n
function valida(){
  let primeiro=null;
  (retira?["nome"]:VALIDA).forEach(id=>{const v=vale(id);$(id).setAttribute("aria-invalid",!v);$("e-"+id).hidden=v;if(!v&&!primeiro)primeiro=$(id)});
  if(primeiro){primeiro.focus();primeiro.scrollIntoView({block:"center",behavior:"smooth"})}
  return !primeiro;
}
VALIDA.forEach(id=>$(id).addEventListener("blur",()=>{if($(id).getAttribute("aria-invalid")==="true"){const v=vale(id);$(id).setAttribute("aria-invalid",!v);$("e-"+id).hidden=v}}));
$("cidade").addEventListener("input",()=>{contasSacola();barra()});   // Sarandi e outras cidades têm taxa própria
DADOS.forEach(id=>$(id).addEventListener("input",()=>{guarda.set(id,$(id).value.trim());if(VALIDA.includes(id)&&vale(id)){$(id).removeAttribute("aria-invalid");$("e-"+id).hidden=true}}));
/* um assunto por bloco, com uma linha em branco entre eles, para ler rápido no WhatsApp. As calorias ficam só no site. */
function mensagem(pago=false){
  const c=contas(),semKcal=d=>d.replace(/, cerca de \d+ kcal.*$/,""),v=id=>$(id).value.trim();
  return [["Olá! Quero fazer um pedido:"],
    ...sacola.map(i=>[`• ${i.q}× ${i.nome} (${semKcal(i.det)}): ${brl(i.un*i.q)}`,...mudancas(i.chave).map(x=>"   - "+x)]),
    [`Subtotal: ${brl(c.sub)}`,c.dq&&`Desconto de ${pct(c.faixa[1])}: −${brl(c.dq)}`,c.dp&&`Pix, ${pctPix} a menos: −${brl(c.dp)}`],
    [linhaTaxa(c.tx).join(": ")],
    [`Total: ${brl(c.total)}`,`Pagamento: ${pag}`,v("cupom")&&`Cupom: ${v("cupom")}`],
    ehPix(pag)&&TEM_PIX?pago?["Já paguei pelo Pix e vou mandar o comprovante aqui."]:[`Chave Pix (CNPJ): ${PIX_CONTA.mostra}`,"Vou mandar o comprovante aqui depois de pagar."]:[],
    [linhaEntrega()],
    [`Nome: ${v("nome")}`,retira?`Retirada em: ${END_RETIRADA||"combinar pelo WhatsApp"}`:`Endereço: ${endereco()}`],
    [v("obs")&&`Alergia ou observação: ${v("obs")}`]
  ].map(b=>b.filter(Boolean).join("\n")).filter(Boolean).join("\n\n");
}
/* ---------- Pix (pix.js): QR Code com o valor do pedido. O site não sabe se foi pago: a pessoa diz que pagou e manda o comprovante na conversa ---------- */
const TEM_PIX=typeof qrSvg==="function";   // se o pix.js não chegar, o pedido segue como antes
/* "" = mostra o QR. Senão, o motivo: o valor ainda pode mudar na conversa, e o QR cobraria errado */
function semQr(c){
  if(!TEM_PIX)return "O Pix vai pela conversa do WhatsApp.";
  if($("cupom").value.trim())return "Com cupom, o valor final e o Pix vão pela conversa do WhatsApp.";
  if(!c.tx.certa)return "A taxa para a sua cidade e o Pix vão pela conversa do WhatsApp.";
  if(sacola.some(i=>aConfirmar(i.tipo,tamanhoDe(i))))return "O valor final e o Pix vão pela conversa do WhatsApp.";
  return "";
}
let pixAberto=null;   // {total, pago e depois (as duas mensagens), linhas, em}; com enviado:true, o pedido já foi e só falta pagar; com so:true, o pedido mudou e não se cobra mais
const pixBom=s=>!!s&&Number.isFinite(s.total)&&s.total>0&&typeof s.pago==="string"&&typeof s.depois==="string"&&Array.isArray(s.linhas)&&Math.abs(Date.now()-s.em)<36e5;
/* o pedido guardado no Pix ainda é o da sacola, e a loja ainda pode atender? */
const pixMudou=s=>{if(!sacola.length)return true;renovaDatas();return mensagem()!==s.depois||!!motivoFechado()};
/* toque duplo: o segundo toque caía num botão da janela que acabou de abrir, e o pedido ia sem a pessoa ver. Teclado e leitor de tela não têm espera */
["conf","pix"].forEach(id=>{const d=$(id),abre=d.showModal.bind(d);let desde=0;
  d.showModal=()=>{desde=performance.now();abre()};
  d.addEventListener("click",e=>{if(e.detail&&performance.now()-desde<700){e.preventDefault();e.stopImmediatePropagation()}},true)});
/* antes de copiar, o botão principal é copiar; depois, é avisar que pagou */
const pixPasso=foi=>{$("pixCopia").classList.toggle("prim",!foi);$("pixPago").classList.toggle("prim",foi)};
function abrePix(s){
  pixAberto=s;const cod=codigoPix(s.total),j=guarda.get("jaPago"),antes=j?.total>0&&Date.now()-j.em<432e5?j.total:0;
  $("pixV").textContent=brl(s.total);$("pixQr").innerHTML=qrSvg(cod);$("pixQr").setAttribute("aria-label",`QR Code do Pix de ${brl(s.total)}`);
  $("pixNome").textContent=EMPRESA.nome;$("pixCnpj").textContent=PIX_CONTA.mostra;$("pixCola").textContent="";$("pixCopia").textContent="Copiar código Pix";
  $("pixCopia").onclick=async()=>{const foi=await copia(cod,$("pixCopia"));$("pixCopia").innerHTML=foi?ic("ok")+"Código copiado":"Não deu para copiar";$("pixCola").textContent=foi?"Cole no app do banco, em Pix copia e cola. O valor já vai preenchido.":`Use o CNPJ acima como chave Pix, no valor de ${brl(s.total)}.`;pixPasso(true);if(!s.enviado){s.copiou=true;guarda.set("pix",s)}};
  $("pixPago").innerHTML=ic("zap")+(s.enviado?"Já paguei, avisar no WhatsApp":"Já paguei, enviar pedido");$("pixPago").href=zap(s.pago);
  $("pixDepois").hidden=!!(s.enviado||s.so);if(!s.enviado)$("pixDepois").href=zap(s.depois);
  $("pixCobra").hidden=!!s.so;$("pixMudou").hidden=!s.so&&!antes;$("pixMudou").textContent=s.so?"O pedido pode ter mudado enquanto você pagava. Se já pagou, avise. Se não pagou, confira de novo.":antes?`Você já avisou que pagou ${brl(antes)}. Se é o mesmo pedido, não pague de novo: toque em “Já paguei” e a loja acerta a diferença.`:"";$("t-pix").textContent=s.so?"Você já pagou este Pix?":"Pague com Pix";$("pixVolta").textContent=s.so?"Não paguei, rever o pedido":"Voltar";pixPasso(!!(s.copiou||s.so||antes));
  if(!$("pix").open)$("pix").showModal();$("pix").scrollTop=0;$("pix").querySelector(".dentro").scrollTop=0;
}
$("confPix").onclick=()=>{
  if(confMudou())return;
  const s={total:contas().total,pago:mensagem(true),depois:mensagem(),linhas:conferido,em:Date.now()};
  guarda.set("pix",s);$("conf").close();abrePix(s);   // guardado: no iPhone, ir ao app do banco pode recarregar o site
};
/* tocar fora não fecha: a pessoa pode já ter pago. Esc faz o mesmo que Voltar */
$("pix").addEventListener("cancel",e=>{e.preventDefault();if(!pixAberto.so)$("pixVolta").click()});
$("pix").addEventListener("close",()=>guarda.set("pix",null));
/* volta para a conferência; se a data ou o pedido mudou com o Pix aberto, o título avisa */
const reconfere=s=>{abreConf();if($("conf").open&&mensagem()!==s.depois)$("t-conf").textContent="O pedido mudou. Confira de novo"};
$("pixVolta").onclick=()=>{const s=pixAberto;$("pix").close();if(s.so){if(tela==="sacola")desenhaSacola()}else if(!s.enviado)reconfere(s)};
/* quem já pagou envia o pedido do jeito que pagou, mesmo se um preço mudou no meio do caminho */
$("pixPago").addEventListener("click",()=>{
  const s=pixAberto;
  if(s.enviado){const e=guarda.get("enviado");if(e){guarda.set("enviado",{...e,pix:"pago",aviso:s.pago});guarda.set("jaPago",null)}setTimeout(()=>{$("pix").close();if(tela==="enviado"&&guarda.get("enviado")){desenhaEnviado();$("t-enviado").focus({preventScroll:true});aviso("Agora mande o comprovante")}},300)}
  else enviou(s.pago,s.linhas,"pago",s.total);
});
$("pixDepois").addEventListener("click",e=>{
  const s=pixAberto;
  if((window.LOJA_MUDOU&&guarda.get("sacola")?.length)||pixMudou(s)){e.preventDefault();guarda.set("pix",null);$("pix").close();reconfere(s);return}
  enviou(s.depois,s.linhas,"depois",s.total);
});
/* pix: "pago", "depois" (tem QR) ou "conversa" (o valor sai na conversa) */
function enviou(msg,linhas,pix,total){
  if(sacola.length)guardaUltimo();guarda.set("enviado",{msg,linhas,em:Date.now(),pix,total,pago:pix==="pago"});if(pix==="pago")guarda.set("jaPago",null);
  setTimeout(()=>{$("conf").close();$("pix").close();ir("enviado")},300);
}
let conferido=[],confMsg="";
/* com a conferência aberta, o endereço pode chegar do CEP, a loja fechar ou o dia vencer: mostra de novo antes de cobrar ou enviar */
function confMudou(){
  const data=renovaDatas()&&!soPronta();
  if(!data&&!(window.LOJA_MUDOU&&guarda.get("sacola")?.length)&&!motivoFechado()&&mensagem()===confMsg)return false;
  $("conf").close();if(data){desenhaSacola();aviso("A data mudou. Confira a entrega",null,"alerta");return true}
  abreConf();if($("conf").open)$("t-conf").textContent="O pedido mudou. Confira de novo";return true;
}
function abreConf(){
  if(guarda.get("enviado")?.pix==="pago"){ir("enviado");aviso("Este pedido já foi enviado como pago");return}   // não cobra duas vezes; mexeu na sacola, o registro some e segue normal
  if(window.LOJA_MUDOU&&guarda.get("sacola")?.length){guarda.set("mudou",true);guarda.set("enviado",null);location.reload();return}   // preço ou item mudou com o site aberto: volta na sacola, já com o valor novo
  if(renovaDatas()&&!soPronta()){desenhaSacola();aviso("A data mudou. Confira a entrega",null,"alerta");return}
  if(nMarm()>MAX_PEDIDO){aviso(MSG_TETO,null,"alerta");return}
  {const m=motivoFechado();if(m){aviso(m,null,"alerta");pintaFechado();$("avFechado").scrollIntoView({block:"center",behavior:"smooth"});return}}
  if(PEDIDO_MINIMO&&contas().sub<PEDIDO_MINIMO){aviso(`O pedido mínimo é de ${brl(PEDIDO_MINIMO)}`,null,"alerta");$("avMin").scrollIntoView({block:"center",behavior:"smooth"});return}
  if(!entregaOk()||!valida())return;
  const c=contas(),sp=soPronta(),ds=diasEntrega();
  $("t-conf").textContent="Confira seu pedido";$("confVolta").textContent="Voltar e ajustar";$("confVolta").onclick=()=>$("conf").close();
  $("confChega").textContent=retira?(sp?"Retire hoje. Combinamos o horário pelo WhatsApp.":"Retire no dia e horário marcados."):sp?"Seu pedido chega hoje. Combinamos o horário pelo WhatsApp.":ds.length>1?"Cada entrega chega no dia marcado, no horário escolhido.":"As marmitas chegam no dia e horário marcados.";
  /* prazo para cancelar no alto, à vista antes de enviar; a regra é a dos termos (index.html) */
  const lim=new Date(ds[0]);lim.setDate(lim.getDate()-1);lim.setHours(22,30,0,0);
  $("confLead").textContent="O pedido abre pronto no WhatsApp. "+(sp?"Só dá para cancelar na hora.":agoraLoja()<lim?"Dá para cancelar até as 22h30 do dia anterior.":"É só enviar.");
  const linhas=[["Itens",composicao()],(c.dq||c.dp)&&["Desconto","− "+brl(centavos(c.dq+c.dp))],c.tx.v&&["Taxa de entrega",brl(c.tx.v)],["Total",brl(c.total)],["Pagamento",pag],[retira?"Retirada":"Entrega",sp?"Hoje":ds.length===1?`${fmtCurto.format(ds[0])}, ${hora}`:`${ds.length} dias (${ds.map(d=>fmtCurto.format(d)).join(", ")}), ${hora}`],retira?["Retirar em",END_RETIRADA||"Combinamos pelo WhatsApp"]:["Endereço",endereco()],$("obs").value.trim()&&["Alergia ou observação",$("obs").value.trim()]].filter(Boolean);
  const dl=$("confDl");dl.innerHTML="";linhas.forEach(([a,b])=>{const t=document.createElement("dt");t.textContent=a;const d=document.createElement("dd");d.textContent=b;d.className="num";if(a==="Total"){t.className="tt";d.className="num tt"}dl.append(t,d)});conferido=linhas;
  const ph=ehPix(pag),falta=ph?semQr(c):"";$("confPix").hidden=!ph||!!falta;$("confZap").hidden=ph&&!falta;
  $("confFinal").textContent=falta||(ph?"Confirmamos o pedido e o Pix pelo WhatsApp.":"Confirmamos o pedido e o valor final pelo WhatsApp.");
  $("confHoje").hidden=false;$("confHoje").textContent=fmtCurto.format(agoraLoja());confMsg=mensagem();$("confZap").href=zap(confMsg);$("conf").showModal();confereLoja(true);   // enquanto a pessoa lê, confere se algo saiu do cardápio; se saiu, confMudou() não deixa cobrar nem enviar
}
$("conf").addEventListener("click",e=>{if(e.target===$("conf"))$("conf").close()});
$("confZap").addEventListener("click",e=>{if(confMudou())e.preventDefault();else enviou(confMsg,conferido,ehPix(pag)?"conversa":"")});   // mudou com a conferência aberta: não envia o antigo
function desenhaEnviado(){
  const e=guarda.get("enviado"),dl=$("envDl");dl.innerHTML="";
  e.linhas.forEach(([a,b])=>{const t=document.createElement("dt"),x=document.createElement("dd");t.textContent=a;x.textContent=b;x.className="num";if(a==="Total"){t.className="tt";x.className="num tt"}dl.append(t,x)});
  $("envTxt").textContent=e.pix?"Toque em enviar no WhatsApp e mande o comprovante do Pix na mesma conversa.":"Agora é só tocar em enviar na conversa do WhatsApp.";
  const paga=e.pix==="depois"&&e.total>0&&TEM_PIX;$("envPix").hidden=!paga;$("envVer").hidden=!(e.pix==="pago"&&e.total>0&&TEM_PIX);$("envFim").classList.toggle("prim",!paga);   // "Já enviei" apaga o pedido daqui: com o Pix por pagar, não é o botão principal
  $("envZap").href=zap(e.aviso||e.msg);   // quem já avisou que pagou reabre o aviso, não o pedido
  $("envCopia").textContent="Copiar o pedido";pose($("enviado").querySelector(".bol"),"comemorando");
}
["input","change","click"].forEach(v=>$("fPedido").addEventListener(v,()=>{const e=guarda.get("enviado");if(e&&mensagem(!!e.pago)!==e.msg)soltaEnviado()}));   // mudou endereço, dia ou pagamento depois de enviar; só tocar não conta
$("envFim").onclick=()=>{fimPedido();ir("inicio");aviso("Obrigado pelo pedido!")};
$("envVer").onclick=$("envPix").onclick=()=>{const e=guarda.get("enviado");if(!e?.total)return;const n=$("nome").value.trim();abrePix({total:e.total,enviado:true,pago:zapPago(e.total,n)})};
const zapPago=(v,n)=>`Olá! Já paguei o Pix de ${brl(v)} do meu pedido${n?`, em nome de ${n}`:""}.\nVou mandar o comprovante aqui.`;
/* copia um texto; no navegador do Instagram e em celular antigo, pelo jeito antigo. O campo entra ao lado do botão: fora da janela aberta ele não recebe foco */
async function copia(t,b){
  try{await navigator.clipboard.writeText(t);return true}
  catch{const a=document.createElement("textarea");a.value=t;a.readOnly=true;a.style.cssText="position:fixed;opacity:0;top:0";b.after(a);a.select();a.setSelectionRange(0,t.length);let ok=false;try{ok=document.execCommand("copy")}catch{}a.remove();b.focus();return ok}
}
$("envCopia").onclick=async()=>{
  const b=$("envCopia"),ok=await copia(guarda.get("enviado")?.msg||"",b);
  b.innerHTML=ok?ic("ok")+"Pedido copiado":"Não deu para copiar";
};

/* ---------- loja aberta ou fechada (o dono controla no painel; regra em loja.js) ---------- */
let estado=estadoLoja();
const bloqueia=()=>!estado.aberto&&LOJA.status.quandoFechada==="bloquear";
const temPronta=()=>sacola.some(i=>i.tipo==="pronta"&&i.marmitas);   // docinho junto de uma encomenda não conta: vai no dia dela
function motivoFechado(){   // por que o pedido não pode sair agora, ou "" se pode
  if(estado.aberto)return "";
  if(bloqueia())return "A loja está fechada e não está recebendo pedidos agora";
  if(soPronta())return nMarm()?"A pronta entrega só funciona com a loja aberta":"Sem marmita no pedido, a entrega é só com a loja aberta. Junte uma marmita para agendar tudo";
  if(temPronta())return "A pronta entrega só funciona com a loja aberta. Tire esses itens para agendar o resto";
  return "";
}
function pintaEstado(){
  estado=estadoLoja();const t=textoEstado(estado),E=$("estado");
  E.classList.toggle("fechado",!estado.aberto);E.replaceChildren();
  const i=document.createElement("i"),b=document.createElement("b"),s=document.createElement("span");i.setAttribute("aria-hidden","true");b.textContent=t.titulo;s.textContent=t.detalhe;E.append(i,b,s);
  const P=$("prontaFechada");P.hidden=estado.aberto;P.textContent=`${t.titulo}. ${t.detalhe}. A pronta entrega volta quando a loja abrir.`;
  $("lPronta").classList.toggle("parada",!estado.aberto);
  if(tela==="sacola")pintaFechado();
}
function pintaFechado(){
  $("doces").hidden=!TEM_DOCE||bloqueia();$("blocoHoje").hidden=!soPronta()||!estado.aberto;
  const A=$("avFechado"),m=motivoFechado();A.hidden=!m;if(m){const t=textoEstado(estado);A.textContent=`${m}. ${t.detalhe}.`}
}
/* o dono pode abrir ou fechar a loja com o site aberto: confere no banco ao voltar para a página e a cada 3 minutos */
let lojaConferida=Date.now();
const confereLoja=(ja)=>{if(!ja&&Date.now()-lojaConferida<20000)return;lojaConferida=Date.now();atualizaEstado().then(ok=>{if(ok)pintaEstado()})};
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;if(venceu()){fimPedido();$("conf").close();$("pix").close();if(tela==="enviado"||tela==="sacola")ir("inicio");else barra()}pintaEstado();confereLoja();
  if($("pix").open&&!pixAberto.enviado&&!pixAberto.so&&(!pixBom(pixAberto)||pixMudou(pixAberto)))abrePix({...pixAberto,so:true})});   // voltou horas depois: não deixa o QR de um pedido vencido na tela
setInterval(()=>{if(!document.hidden)confereLoja()},180000);
setInterval(pintaEstado,60000);
/* textos da tela inicial que dependem do cardápio, dos descontos e da entrega */
{
  const sem0=v=>brl(v).replace(",00","");
  const porMarmita=[...PRATOS.map(p=>Math.min(...Object.values(p.preco))),...COMBOS.map(c=>c.preco.P/5),...[...new Set(PROTS.map(p=>p[2]))].map(t=>PRECOS[t][0]+Math.min(...CARBOS.map(c=>c[2]))),...PRONTA.filter(p=>!p.naoMarmita&&!p.esgotado).map(p=>p.preco)].filter(v=>v>0);
  if(LOJA.aPartir>0)$("aPartir").textContent=`A partir de ${sem0(LOJA.aPartir)}`;   // valor escolhido no painel
  else if(porMarmita.length)$("aPartir").textContent=`A partir de ${sem0(Math.floor(Math.min(...porMarmita)))}`;
  const G=$("ganhos"),top=DESC_QTD[0];G.replaceChildren();
  const li=(n,t,txt)=>{const l=document.createElement("li"),b=document.createElement("b"),s=document.createElement("span");b.textContent=n;s.textContent=t;if(txt)l.className="txt";l.append(b,s);G.append(l)};
  if(top)li("Desconto progressivo!","Quanto mais marmita, mais barato!",true);
  if(PIX)li(pctPix,top?"Desconto extra pagando no Pix!":"De desconto pagando no Pix!");
  G.hidden=!G.children.length;
  $("pagAjuda").textContent=PIX?`${pctPix} de desconto no Pix.`:"";$("pagAjuda").hidden=!PIX;
  $("aPartirDia").textContent=`Dia e horário, a partir de ${Math.round((amanha-hoje)/864e5)===1?"amanhã":fmtLongo.format(amanha)}.`;
}

/* barra de baixo */
function barra(){
  const c=contas(),n=nItens();
  pintaDeNovo();pintaDoces();
  $("nSacola").hidden=!n;$("nSacola").textContent=n>99?"99+":n;$("abreSacola").setAttribute("aria-label",n?`Sacola, ${n} ${n===1?"item":"itens"}`:"Sacola, vazia");
  const naAj=tela==="ajustar"&&!!aj;
  if(barra.em!==naAj)$("bTotal")._v=null;barra.em=naAj;contar($("bTotal"),naAj?precoCombo(aj.c,aj.t,aj.mods):tela==="sacola"?c.total:c.itens);   // a taxa só entra na conta na sacola, onde aparece a cidade
  $("tres").hidden=ultimo.length>0;
  const rq=resumoQtd();$("bInfo").textContent=n?`${rq}${rq.includes("+")?"":tela==="sacola"&&c.tx.v?", com a entrega":c.dq||c.dp?", com desconto":""}`:"Sua sacola está vazia";   // com marmitas e outros itens, o texto já é longo
  const naSacola=tela==="sacola";
  $("barra").classList.toggle("fora",tela==="enviado"||(!n&&!naAj));
  $("bAcao").textContent=naSacola?"Revisar e enviar":"Ver sacola";
  $("bAcao").onclick=naSacola?abreConf:()=>ir("sacola");
  if(naAj){$("bInfo").textContent=aj.mods.size?`${aj.mods.size} ${aj.mods.size===1?"mudança":"mudanças"}`:"Combo original";$("bAcao").textContent=aj.chave?"Salvar":"Adicionar";$("bAcao").onclick=salvaAjuste}
}

/* abertura: o Bolota treina uma vez e fica em pose */
const cena=$("cena");if(calmo.matches)cena.classList.add("parado");else Promise.race([Promise.all([...cena.children].map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,2500))]).then(()=>{cena.classList.add("toca");setTimeout(()=>{cena.classList.remove("toca");cena.classList.add("parado")},2620)});
/* tecla "próximo" do celular: vai para o campo seguinte, em vez de enviar o formulário pela metade */
document.addEventListener("keydown",e=>{
  const c=e.target;if(e.key!=="Enter"||!c.matches?.("#fPedido input.ent,#fPersonal input.ent"))return;
  e.preventDefault();if(c.enterKeyHint!=="next"){c.blur();return}
  const l=[...c.form.querySelectorAll("input.ent,textarea.ent")].filter(x=>x.offsetParent);l[l.indexOf(c)+1]?.focus();
});
/* início */
pintaEstado();
let h0=location.hash.slice(1),limpou=false;
/* pedido já enviado: antes das 12 horas, abrir na sacola mostra o pedido pronto; depois, a sacola começa vazia */
if(venceu()){fimPedido();limpou=true;if(h0==="enviado"||h0==="sacola")h0=""}
else if(h0==="sacola"&&guarda.get("enviado")?.em)h0="enviado";
if(TELAS.includes(h0)&&h0!=="inicio")ir(h0,false);else barra();
/* foi ao app do banco e o celular recarregou o site: volta no mesmo Pix, por até 1 hora */
{const s=guarda.get("pix");if(TEM_PIX&&pixBom(s)&&!guarda.get("enviado")){if(tela!=="sacola")ir("sacola",false);abrePix({...s,so:pixMudou(s)})}else guarda.set("pix",null)}
/* aviso único em cada lista com preço ainda não confirmado */
[["avPratos",PROVISORIO.pratos&&PRATOS.length],["avPronta",PROVISORIO.pronta&&PRONTA.length],["avDoces",PROVISORIO.pronta&&DOCES.length]].forEach(([id,v])=>{if(!$(id))return;$(id).hidden=!v;$(id).textContent="Preços a confirmar pelo WhatsApp."});
if(WHATSAPP){$("duvida").hidden=false;$("duvidaZap").href=zap("Olá! Tenho uma dúvida.")}
/* toque dado antes de o cardápio chegar */
document.removeEventListener("click",window.cedo);
if(window.toqueCedo){const b=window.toqueCedo;window.toqueCedo=null;b.removeAttribute("aria-busy");ir(b.dataset.ir)}
if(saiuDaSacola&&!limpou){guarda.set("sacola",sacola);if(tela!=="enviado")aviso(saiuDaSacola===1?"1 item da sacola não está mais disponível":`${saiuDaSacola} itens da sacola não estão mais disponíveis`,null,"alerta")}
else if((precoMudou||guarda.get("mudou"))&&sacola.length){guarda.set("sacola",sacola);if(tela!=="enviado")aviso("O cardápio mudou. Confira",null,"alerta")}   // pedido já enviado não muda mais: sem aviso
guarda.set("mudou",null);
window.abriu=true;   // última linha: o index.html avisa se ela não rodar
