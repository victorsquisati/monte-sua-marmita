/* Dias de Marmita · painel do dono.
   Lê e grava os dados da loja pelas funções de ../v9/loja.js (hoje no próprio navegador; depois, no banco). */
const $ = id => document.getElementById(id);
const ic = n => `<svg class="icone" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const brl = v => new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(v);
const fotoAdm = a => !a ? null : /^(data:|https?:)/.test(a) ? a : `../v9/img/${a.includes("/")?a:"comida/"+a}.webp`;
const el = (tag, props={}, ...filhos) => {const e=document.createElement(tag);Object.assign(e,props);e.append(...filhos.filter(f=>f!=null));return e};
/* números como o brasileiro digita: "7,5", "1.200,50" ou "7.5" */
const num = s => {s=String(s??"").trim().replace(/\s|R\$|%/g,"");if(s.includes(","))s=s.replace(/\./g,"").replace(",",".");return s===""?NaN:+s};
const fmtNum = v => v==null||v===""||isNaN(v)?"":String(Math.round(v*100)/100).replace(".",",");
const SEMANA = ["D","S","T","Q","Q","S","S"];
const fmtData = new Intl.DateTimeFormat("pt-BR",{weekday:"short",day:"numeric",month:"short"});

let D = juntaLoja(LOJA_PADRAO, lojaSalva());

/* ---------- aviso e gravação ---------- */
let avisoT;
function aviso(t, ruim){const a=$("aviso");a.textContent=t;a.classList.toggle("ruim",!!ruim);a.classList.add("on");clearTimeout(avisoT);avisoT=setTimeout(()=>a.classList.remove("on"),ruim?4200:1800)}
function grava(msg="Salvo"){
  if(!salvaLoja(D)){aviso("Não deu para salvar: acabou o espaço deste aparelho. Use fotos menores.",true);return false}
  aviso(msg);return true;
}

/* pergunta dentro do painel (o confirm() do navegador some em alguns lugares) */
function pergunta(texto,sim="Confirmar",perigo=false){return new Promise(r=>{
  const d=$("pergunta");$("pgTexto").textContent=texto;$("pgSim").textContent=sim;$("pgSim").className="bt prim cheio"+(perigo?" perigo":"");
  let feito=false;const fim=v=>{if(feito)return;feito=true;if(d.open)d.close();r(v)};
  $("pgSim").onclick=()=>fim(true);$("pgNao").onclick=()=>fim(false);d.onclose=()=>fim(false);
  d.onclick=e=>{if(e.target===d)fim(false)};d.showModal();$("pgNao").focus()})}

/* ---------- entrar e sair ---------- */
const sessao={tem:()=>{try{return !!sessionStorage.getItem("ddm.painel")}catch(e){return false}},poe:v=>{try{v?sessionStorage.setItem("ddm.painel","1"):sessionStorage.removeItem("ddm.painel")}catch(e){}}};
function mostraPainel(){$("entrar").hidden=true;$("painel").hidden=false;$("demo").hidden=!MODO_DEMO;desenhaTudo();vaiAba(location.hash.slice(1)||"loja")}
$("fEntrar").onsubmit=e=>{e.preventDefault();sessao.poe(true);mostraPainel()};
$("sair").onclick=()=>{sessao.poe(false);$("painel").hidden=true;$("entrar").hidden=false;history.replaceState(null,"",location.pathname)};

/* ---------- abas ---------- */
const ABAS=["loja","prod","ent","aj"];
function vaiAba(a){
  if(!ABAS.includes(a))a="loja";
  ABAS.forEach(x=>$("a-"+x).hidden=x!==a);
  document.querySelectorAll(".abas button").forEach(b=>b.dataset.aba===a?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));
  if(location.hash.slice(1)!==a)history.replaceState(null,"","#"+a);
  scrollTo({top:0});
}
document.querySelectorAll(".abas button").forEach(b=>b.onclick=()=>vaiAba(b.dataset.aba));

/* ---------- dias da semana (usado na loja e na entrega) ---------- */
function chipsDias(box, lista, aoMudar){
  box.replaceChildren(...SEMANA.map((l,i)=>{
    const b=el("button",{type:"button",textContent:l});b.setAttribute("aria-label",DIAS_SEMANA[i]);b.setAttribute("aria-pressed",lista.includes(i));
    b.onclick=()=>{const k=lista.indexOf(i);if(k>=0){if(lista.length<2){aviso("Deixe pelo menos um dia marcado",true);return}lista.splice(k,1)}else{lista.push(i);lista.sort()}b.setAttribute("aria-pressed",lista.includes(i));aoMudar()};
    return b}));
}

/* ======================= LOJA ======================= */
function pintaStatus(){
  const s=D.status, est=estadoLoja(D), t=textoEstado(est,D), hoje=isoDia(new Date());
  $("status").classList.toggle("fechado",!est.aberto);
  $("stTitulo").textContent=t.titulo;$("stDetalhe").textContent=t.detalhe;
  const B=$("stBotao");
  if(s.modo!=="horario"){B.textContent=est.aberto?"Fechar a loja":"Abrir a loja";B.onclick=()=>{s.aberto=!est.aberto;grava(s.aberto?"Loja aberta":"Loja fechada");pintaStatus()}}
  else{B.textContent=est.aberto?"Fechar por hoje":"Abrir hoje";B.onclick=()=>{s.excecao={data:hoje,aberto:!est.aberto};grava(est.aberto?"Fechada até amanhã":"Aberta hoje");pintaStatus()}}
  const E=$("stExcecao"),ex=s.modo==="horario"&&s.excecao&&s.excecao.data===hoje;E.hidden=!ex;
  if(ex){E.replaceChildren(el("span",{textContent:s.excecao.aberto?"Hoje a loja fica aberta fora do horário.":"Hoje a loja fica fechada o dia todo."}),el("button",{type:"button",textContent:"Voltar ao horário normal",onclick:()=>{s.excecao=null;grava();pintaStatus()}}))}
}
function desenhaLoja(){
  const s=D.status;
  document.querySelectorAll("[name=modo]").forEach(r=>{r.checked=r.value===(s.modo==="horario"?"horario":"manual");r.onchange=()=>{s.modo=r.value;$("horario").hidden=s.modo!=="horario";grava();pintaStatus()}});
  $("horario").hidden=s.modo!=="horario";
  s.dias=Array.isArray(s.dias)?s.dias:[];chipsDias($("stDias"),s.dias,()=>{grava();pintaStatus()});
  $("stAbre").value=s.abre||"";$("stFecha").value=s.fecha||"";
  const salvaHora=()=>{const a=$("stAbre").value,f=$("stFecha").value;   // só salva se as duas horas existem e fechar vem depois de abrir
    if(minutos(a)==null||minutos(f)==null){aviso("Preencha a hora de abrir e a de fechar",true);$("stAbre").value=s.abre||"";$("stFecha").value=s.fecha||"";return}
    if(minutos(f)<=minutos(a)){aviso("A hora de fechar precisa ser depois da de abrir",true);$("stAbre").value=s.abre||"";$("stFecha").value=s.fecha||"";return}
    s.abre=a;s.fecha=f;grava();pintaStatus()};
  $("stAbre").onchange=salvaHora;$("stFecha").onchange=salvaHora;
  document.querySelectorAll("[name=fechada]").forEach(r=>{r.checked=r.value===(s.quandoFechada||"agendar");r.onchange=()=>{s.quandoFechada=r.value;grava()}});
  $("stMsg").value=s.mensagem||"";$("stMsg").onchange=()=>{s.mensagem=$("stMsg").value.trim();grava();pintaStatus()};
  pintaStatus();
}
setInterval(()=>{if(!$("painel").hidden)pintaStatus()},30000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!$("painel").hidden)pintaStatus()});

/* ======================= PRODUTOS ======================= */
const CAT={combos:{novo:"Novo combo",nome:"combo",ajuda:"Cada combo tem 5 marmitas, em P, M e G."},pratos:{novo:"Novo prato",nome:"prato",ajuda:"Pratos da casa, em P, M e G."},pronta:{novo:"Novo item",nome:"item",ajuda:"Congelados que chegam no mesmo dia. Só aparecem com a loja aberta."}};
let cat="combos";
document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{cat=b.dataset.cat;document.querySelectorAll(".seg button").forEach(x=>x.setAttribute("aria-selected",x===b));desenhaProdutos()});
const resumoPreco=p=>p.preco&&typeof p.preco==="object"?["P","M","G"].map(t=>`${t} ${brl(+p.preco[t]||0).replace(",00","")}`).join(" · "):brl(+p.preco||0);
function desenhaProdutos(){
  const lista=D[cat],U=$("produtos");$("prodAjuda").textContent=CAT[cat].ajuda;$("novo").querySelector("span").textContent=CAT[cat].novo;
  U.replaceChildren(...lista.map((p,i)=>{
    const f=fotoAdm(p.img),mini=f?el("img",{className:"mini",src:f,width:56,height:56,alt:"",loading:"lazy"}):el("span",{className:"mini",innerHTML:ic("foto")});
    const ed=el("button",{type:"button",className:"edita",onclick:()=>abreEditor(i)},el("b",{textContent:p.n}),el("span",{className:"num",textContent:resumoPreco(p)}),p.oculto?el("em",{textContent:"Oculto no site"}):null);
    ed.setAttribute("aria-label",`Editar ${p.n}`);
    const sobe=el("button",{type:"button",innerHTML:ic("sobe"),disabled:i===0,onclick:()=>move(i,-1)}),desce=el("button",{type:"button",innerHTML:ic("desce"),disabled:i===lista.length-1,onclick:()=>move(i,1)});
    sobe.setAttribute("aria-label",`Subir ${p.n}`);desce.setAttribute("aria-label",`Descer ${p.n}`);
    return el("li",{className:p.oculto?"oculto":""},mini,ed,el("div",{className:"ordem"},sobe,desce))}));
  if(!lista.length)U.append(el("li",{},el("span",{className:"mini",innerHTML:ic("prod")}),el("span",{className:"nota",textContent:"Nenhum produto aqui ainda."})));
}
function move(i,d){const l=D[cat],[x]=l.splice(i,1);l.splice(i+d,0,x);grava("Ordem salva");desenhaProdutos();$("produtos").children[i+d]?.querySelectorAll(".ordem button")[d<0?0:1]?.focus()}
$("novo").onclick=()=>abreEditor(null);

/* editor */
const RESTR=["Sem lactose","Sem glúten","Vegetariano","Low carb"];
let edIdx=null, edImg=null;
const mostra=(id,v)=>$(id).hidden=!v;
function abreEditor(i){
  edIdx=i;const novo=i==null,p=novo?{n:"",preco:cat==="pronta"?0:{P:"",M:"",G:""},itens:["","","","",""],kcal:{}}:D[cat][i];
  $("edTitulo").textContent=novo?CAT[cat].novo:`Editar ${CAT[cat].nome}`;
  edImg=p.img||null;pintaFoto();
  $("edNome").value=p.n||"";$("edDesc").value=p.d||"";
  const combo=cat==="combos",pronta=cat==="pronta";
  mostra("edDescL",!combo);mostra("edItensF",combo);mostra("edKcalF",!pronta);mostra("edFichaF",!pronta);mostra("edMarmitaF",pronta);
  mostra("edPrecos3",!pronta);mostra("edPrecoUL",pronta);
  const itens=[...(p.itens||[])];while(itens.length<5)itens.push("");
  $("edItens").replaceChildren(...itens.slice(0,5).map((t,k)=>{const x=el("input",{type:"text",value:t,maxLength:70,placeholder:k?"":"Ex.: Arroz com frango grelhado"});x.setAttribute("aria-label",`Marmita ${k+1}`);return x}));
  ["P","M","G"].forEach(t=>{$("edP"+t).value=!pronta&&p.preco?.[t]?fmtNum(p.preco[t]):"";$("edK"+t).value=p.kcal?.[t]||""});
  $("edPU").value=pronta&&p.preco?fmtNum(p.preco):"";
  $("edProt").value=p.prot||"";$("edTop").checked=!!p.top;document.querySelector(`[name=edMarmita][value=${p.naoMarmita||p.doce?"nao":"sim"}]`).checked=true;$("edMostra").checked=!p.oculto;
  $("edRestr").replaceChildren(...RESTR.map(r=>{const c=el("input",{type:"checkbox",value:r,checked:(p.restr||[]).includes(r)});return el("label",{},c,r)}));
  $("edApaga").hidden=novo;
  ["edNome","edPP","edPM","edPG","edPU"].forEach(id=>$(id).removeAttribute("aria-invalid"));["edNomeErro","edItensErro","edPrecoErro"].forEach(id=>$(id).hidden=true);
  $("edItens").querySelectorAll("input").forEach(x=>x.removeAttribute("aria-invalid"));
  $("editor").showModal();$("fEditor").scrollTop=0;
}
function pintaFoto(){const f=fotoAdm(edImg);$("edFoto").innerHTML=f?"":ic("foto");if(f)$("edFoto").append(el("img",{src:f,alt:"Foto do produto"}));$("edSemFoto").hidden=!edImg}
$("edSemFoto").onclick=()=>{edImg=null;pintaFoto()};
$("edFecha").onclick=()=>$("editor").close();
$("editor").addEventListener("click",e=>{if(e.target===$("editor"))$("editor").close()});
/* foto: reduz no próprio aparelho antes de guardar, para o site continuar leve */
$("edArquivo").onchange=async()=>{
  const f=$("edArquivo").files[0];$("edArquivo").value="";if(!f)return;
  try{
    const bmp=await createImageBitmap(f,{imageOrientation:"from-image"}),max=900,k=Math.min(1,max/Math.max(bmp.width,bmp.height));
    const c=el("canvas",{width:Math.round(bmp.width*k),height:Math.round(bmp.height*k)});c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
    let url=c.toDataURL("image/webp",.78);if(!url.startsWith("data:image/webp"))url=c.toDataURL("image/jpeg",.8);
    edImg=url;pintaFoto();aviso(`Foto pronta (${Math.round(url.length*.75/1024)} KB)`);
  }catch(e){aviso("Não deu para abrir essa foto. Tente outra.",true)}
};
function leEditor(){
  const pronta=cat==="pronta",combo=cat==="combos",nome=$("edNome").value.replace(/[<>]/g,"").trim().replace(/\s+/g," ");let ok=true,primeiro=null;
  const marca=(id,ruim)=>{$(id).setAttribute("aria-invalid",ruim);if(ruim){ok=false;primeiro??=$(id)}};
  const repetido=D[cat].some((p,i)=>i!==edIdx&&p.n.toLowerCase()===nome.toLowerCase());
  marca("edNome",!nome||repetido);$("edNomeErro").hidden=!(!nome||repetido);$("edNomeErro").textContent=!nome?"Coloque o nome.":"Já existe um com esse nome.";
  let itens=[];
  if(combo){const xs=[...$("edItens").querySelectorAll("input")];itens=xs.map(x=>x.value.trim().replace(/\s+/g," "));
    let ruim=false;xs.forEach((x,k)=>{const r=!/^\S.* com \S/i.test(itens[k]);x.setAttribute("aria-invalid",r);if(r){ruim=true;primeiro??=x}});if(ruim)ok=false;$("edItensErro").hidden=!ruim;
    itens=itens.map(t=>t.replace(/ com /i," com ").replace(/^./,c=>c.toUpperCase()))}
  let preco;
  if(pronta){preco=num($("edPU").value);marca("edPU",!(preco>0))}
  else{preco={};["P","M","G"].forEach(t=>{preco[t]=num($("edP"+t).value);marca("edP"+t,!(preco[t]>0))})}
  $("edPrecoErro").hidden=pronta?num($("edPU").value)>0:["P","M","G"].every(t=>num($("edP"+t).value)>0);
  if(!ok){primeiro?.focus();return null}
  const antigo=edIdx==null?{}:D[cat][edIdx],p={...antigo,n:nome,preco};
  if(edImg)p.img=edImg;else delete p.img;
  if(!combo)p.d=$("edDesc").value.replace(/[<>]/g,"").trim();
  if(combo)p.itens=itens;
  if(!pronta){const k={};["P","M","G"].forEach(t=>{const v=$("edK"+t).value.replace(/[<>]/g,"").trim();if(v)k[t]=/kcal/i.test(v)?v:v+" kcal"});p.kcal=k}   // combos e pratos
  if(!pronta){const pr=$("edProt").value.trim(),rs=[...$("edRestr").querySelectorAll("input:checked")].map(x=>x.value);
    if(pr)p.prot=pr;else delete p.prot;if(rs.length)p.restr=rs;else delete p.restr;if($("edTop").checked)p.top=true;else delete p.top}
  delete p.doce;if(pronta&&document.querySelector("[name=edMarmita]:checked")?.value==="nao")p.naoMarmita=true;else delete p.naoMarmita;
  if($("edMostra").checked)delete p.oculto;else p.oculto=true;
  return p;
}
$("edSalva").onclick=()=>{
  const p=leEditor();if(!p)return;
  const antes=edIdx==null?null:D[cat][edIdx];
  if(edIdx==null)D[cat].push(p);else D[cat][edIdx]=p;
  if(!grava(edIdx==null?`${p.n} criado`:"Salvo")){if(edIdx==null)D[cat].pop();else D[cat][edIdx]=antes;return}
  $("editor").close();desenhaProdutos();
};
$("edApaga").onclick=async()=>{
  const p=D[cat][edIdx];if(!await pergunta(`Excluir “${p.n}”? Se quiser só tirar do site por um tempo, desligue “Mostrar no site”.`,"Excluir",true))return;
  D[cat].splice(edIdx,1);grava(`${p.n} excluído`);$("editor").close();desenhaProdutos();
};

/* ======================= ENTREGA ======================= */
function desenhaEntrega(){
  const e=D.entrega;e.dias=Array.isArray(e.dias)?e.dias:[];e.semEntrega=Array.isArray(e.semEntrega)?e.semEntrega:[];
  chipsDias($("enDias"),e.dias,()=>grava());
  const temCorte=minutos(e.corte)!=null;$("enTemCorte").checked=temCorte;$("enCorteL").hidden=!temCorte;$("enCorte").value=temCorte?e.corte:"18:00";
  $("enTemCorte").onchange=()=>{const on=$("enTemCorte").checked;$("enCorteL").hidden=!on;e.corte=on?$("enCorte").value||"18:00":"";grava()};
  $("enCorte").onchange=()=>{if($("enTemCorte").checked){e.corte=$("enCorte").value;grava()}};
  $("enData").min=isoDia(new Date());
  const pintaDatas=()=>{const hoje=isoDia(new Date());e.semEntrega=e.semEntrega.filter(d=>d>=hoje).sort();
    $("enDatas").replaceChildren(...e.semEntrega.map(d=>{const [a,m,di]=d.split("-").map(Number),x=el("button",{type:"button",innerHTML:ic("x"),onclick:()=>{e.semEntrega=e.semEntrega.filter(z=>z!==d);grava();pintaDatas()}});x.setAttribute("aria-label",`Tirar ${d}`);return el("li",{},fmtData.format(new Date(a,m-1,di)),x)}))};
  pintaDatas();
  $("enDataAdd").onclick=()=>{const v=$("enData").value;if(!v){aviso("Escolha a data",true);return}if(v<isoDia(new Date())){aviso("Escolha uma data de hoje em diante",true);return}if(!e.semEntrega.includes(v))e.semEntrega.push(v);$("enData").value="";grava();pintaDatas()};
  const pintaHoras=()=>$("enHoras").replaceChildren(...e.horarios.map((h,i)=>{const x=el("button",{type:"button",innerHTML:ic("x"),onclick:()=>{if(e.horarios.length<2){aviso("Deixe pelo menos um horário",true);return}e.horarios.splice(i,1);grava();pintaHoras()}});x.setAttribute("aria-label",`Tirar ${h}`);return el("li",{},h,x)}));
  pintaHoras();
  $("enHoraAdd").onclick=()=>{const v=$("enHora").value.replace(/[<>"]/g,"").trim().replace(/\s+/g," ");if(!v){aviso("Escreva o horário",true);return}if(e.horarios.some(h=>h.toLowerCase()===v.toLowerCase())){aviso("Esse horário já está na lista",true);return}e.horarios.push(v);$("enHora").value="";grava();pintaHoras()};
  numero("enMaxDias",()=>e.maxDias,v=>e.maxDias=v,1,7);
  numero("enJanela",()=>e.janela,v=>e.janela=v,7,120);
}
function numero(id,le,poe,min,max,fator=1){   // campo numérico que salva ao sair, dentro dos limites
  const x=$(id);x.value=le()!=null?fmtNum(le()*fator):"";
  x.onchange=()=>{let v=num(x.value);if(isNaN(v)){x.value=fmtNum(le()*fator);return}v=Math.min(max,Math.max(min,v));x.value=fmtNum(v);poe(v/fator);grava()};
}

/* ======================= AJUSTES ======================= */
function desenhaAjustes(){
  const z=D.whatsapp||"";$("ajZap").value=z.startsWith("55")&&z.length>=12?z.slice(2):z;$("ajZapVazio").hidden=!!z;
  $("ajZap").onchange=()=>{const d=$("ajZap").value.replace(/\D/g,"").replace(/^0+/,"").replace(/^55(?=\d{10,11}$)/,"");const ok=!d||d.length===10||d.length===11;
    $("ajZap").setAttribute("aria-invalid",!ok);$("ajZapErro").hidden=ok;if(!ok)return;D.whatsapp=d?"55"+d:"";$("ajZapVazio").hidden=!!d;grava(d?"WhatsApp salvo":"WhatsApp apagado")};
  [["ajNome","nome"],["ajCnpj","cnpj"],["ajContato","contato"],["ajEndereco","endereco"]].forEach(([id,k])=>{$(id).value=D.empresa[k]||"";$(id).onchange=()=>{D.empresa[k]=$(id).value.trim();if(k==="nome"&&!D.empresa.nome){D.empresa.nome=LOJA_PADRAO.empresa.nome;$(id).value=D.empresa.nome}grava()}});
  const pg=D.pagamento;
  const pintaFormas=()=>$("ajFormas").replaceChildren(...pg.formas.map((f,i)=>{const x=el("button",{type:"button",innerHTML:ic("x"),onclick:()=>{if(pg.formas.length<2){aviso("Deixe pelo menos uma forma de pagamento",true);return}pg.formas.splice(i,1);grava();pintaFormas()}});x.setAttribute("aria-label",`Tirar ${f}`);return el("li",{},f,x)}));
  pintaFormas();
  $("ajFormaAdd").onclick=()=>{const v=$("ajForma").value.replace(/[<>"]/g,"").trim().replace(/\s+/g," ");if(!v)return;if(!pg.formas.some(f=>f.toLowerCase()===v.toLowerCase()))pg.formas.push(v);$("ajForma").value="";grava();pintaFormas()};
  numero("ajPix",()=>pg.pix,v=>pg.pix=v,0,30,100);
  const pintaFaixas=()=>{pg.descQtd.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);$("ajFaixas").replaceChildren(...pg.descQtd.map((f,i)=>{
    const n=el("input",{type:"number",min:2,value:f[0],inputMode:"numeric"}),p=el("input",{type:"text",value:fmtNum(f[1]*100),inputMode:"decimal"});
    const salva=()=>{const a=Math.max(2,Math.round(+n.value||0)),b=Math.min(50,Math.max(0,num(p.value)||0))/100;pg.descQtd[i]=[a,b];grava();pintaFaixas()};n.onchange=salva;p.onchange=salva;
    const x=el("button",{type:"button",innerHTML:ic("x"),onclick:()=>{pg.descQtd.splice(i,1);grava();pintaFaixas()}});x.setAttribute("aria-label","Tirar esta faixa");
    return el("li",{},el("label",{},"A partir de (marmitas)",n),el("label",{},"Desconto (%)",p),x)}));
    let mx=0;const fora=pg.descQtd.filter(f=>{const v=f[1]>mx;if(v)mx=f[1];return !v});   // o site ignora faixa que não dá mais que a anterior
    $("ajFaixaNota").hidden=!fora.length;$("ajFaixaNota").textContent=fora.length?`Não vale no site: ${fora.map(f=>`a partir de ${f[0]} (${fmtNum(f[1]*100)}%)`).join(", ")}. Cada faixa precisa dar mais desconto que a anterior.`:""};
  pintaFaixas();
  $("ajFaixaAdd").onclick=()=>{const ult=pg.descQtd.reduce((m,f)=>Math.max(m,f[0]),0);pg.descQtd.push([ult?ult+5:10,0.02]);grava();pintaFaixas()};
  const li=D.limites;
  numero("ajMin",()=>li.pedidoMinimo,v=>li.pedidoMinimo=v,0,10000);
  numero("ajMax",()=>li.maxPedido,v=>li.maxPedido=Math.round(v),1,5000);
  numero("ajQmax",()=>li.qmax,v=>li.qmax=Math.round(v),1,999);
  ["P","M","G"].forEach(t=>numero("ajG"+t,()=>D.porcao.gramas[t],v=>D.porcao.gramas[t]=Math.round(v),0,1000));
  numero("ajLeg",()=>D.porcao.legumes,v=>D.porcao.legumes=Math.round(v),0,1000);
  [["ajProvPratos","pratos"],["ajProvPronta","pronta"],["ajProvG","tamanhoG"]].forEach(([id,k])=>{$(id).checked=!!D.provisorio[k];$(id).onchange=()=>{D.provisorio[k]=$(id).checked;grava()}});
}
$("ajExporta").onclick=()=>{
  const {salvoEm,...dados}=D,b=new Blob([JSON.stringify(dados,null,2)],{type:"application/json"}),a=el("a",{href:URL.createObjectURL(b),download:`dias-de-marmita-dados-${isoDia(new Date())}.json`});
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$("ajImporta").onchange=async()=>{
  const f=$("ajImporta").files[0];$("ajImporta").value="";if(!f)return;
  try{const o=JSON.parse(await f.text());if(!o||!Array.isArray(o.combos)||!Array.isArray(o.pronta))throw 0;
    if(!await pergunta("Trocar tudo o que está no painel por essa cópia?","Trocar"))return;
    D=juntaLoja(LOJA_PADRAO,o);if(grava("Cópia carregada"))desenhaTudo()}
  catch(e){aviso("Esse arquivo não é uma cópia do painel",true)}
};
$("ajPadrao").onclick=async()=>{
  if(!await pergunta("Voltar tudo ao padrão? Produtos, preços e ajustes feitos aqui serão perdidos. Baixe uma cópia antes, se quiser guardar.","Voltar ao padrão",true))return;
  apagaLojaSalva();D=juntaLoja(LOJA_PADRAO,null);desenhaTudo();aviso("Tudo voltou ao padrão");
};

function desenhaTudo(){desenhaLoja();desenhaProdutos();desenhaEntrega();desenhaAjustes()}

/* outro aparelho ou aba mudou os dados: recarrega */
addEventListener("storage",e=>{if(e.key===LOJA_CHAVE&&!$("painel").hidden&&!$("editor").open){D=juntaLoja(LOJA_PADRAO,lojaSalva());desenhaTudo()}});

if(sessao.tem())mostraPainel();else $("entrar").hidden=false;
