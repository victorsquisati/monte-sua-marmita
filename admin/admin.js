/* Dias de Marmita · painel do dono.
   Lê e grava os dados da loja no Supabase (configurado em ../v9/loja.js). Só entra quem tem e-mail na tabela donos. */
const $ = id => document.getElementById(id);
const ic = n => `<svg class="icone" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const brl = v => new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(v);
const fotoAdm = a => !a ? null : /^(data:|https?:)/.test(a) ? a : `../v9/img/${a.includes("/")?a:(REAIS.has(a)?"cliente/":"comida/")+a}.webp`;
const el = (tag, props={}, ...filhos) => {const e=document.createElement(tag);Object.assign(e,props);e.append(...filhos.filter(f=>f!=null));return e};
/* números como o brasileiro digita: "7,5", "1.200,50", "1.200" (mil e duzentos) ou "7.5" */
const num = s => {s=String(s??"").trim().replace(/\s|R\$|%/g,"");if(s.includes(","))s=s.replace(/\./g,"").replace(",",".");else if(/^[1-9]\d{0,2}(\.\d{3})+$/.test(s))s=s.replace(/\./g,"");return s===""?NaN:Math.round(+s*100)/100};
const fmtNum = v => v==null||v===""||isNaN(v)?"":String(Math.round(v*100)/100).replace(".",",");
const SEMANA = ["D","S","T","Q","Q","S","S"];
const fmtData = new Intl.DateTimeFormat("pt-BR",{weekday:"short",day:"numeric",month:"short"});

let D = juntaLoja(LOJA_PADRAO, MODO_DEMO ? lojaSalva() : null);

/* ---------- aviso e gravação ---------- */
let avisoT;
/* com uma janela aberta, o aviso vai para dentro dela: fora, ficaria escondido atrás */
function aviso(t, ruim){const a=$("aviso");([...document.querySelectorAll("dialog[open]")].pop()||document.body).append(a);a.textContent=t;a.classList.toggle("ruim",!!ruim);a.classList.add("on");clearTimeout(avisoT);avisoT=setTimeout(()=>a.classList.remove("on"),ruim?4200:1800)}
document.addEventListener("close",e=>{if(e.target.contains($("aviso")))document.body.append($("aviso"))},true);

/* banco: cada mudança vai para o Supabase meio segundo depois (várias mudanças seguidas viram um envio só).
   O painel já mostra a mudança na hora; se a internet falhar, tenta de novo até conseguir. */
const CHAVE_SESSAO = MODO_DEMO ? "" : `sb-${new URL(SUPABASE.url).hostname.split(".")[0]}-auth-token`;   // onde a biblioteca guarda a entrada neste aparelho
const sb = MODO_DEMO||typeof supabase==="undefined" ? null : supabase.createClient(SUPABASE.url, SUPABASE.chave, {auth:{storageKey:CHAVE_SESSAO}});   // sem a biblioteca (internet caiu ao abrir), avisa no fim do arquivo
const PASTA_FOTOS = MODO_DEMO ? "" : `${SUPABASE.url}/storage/v1/object/public/fotos/`;
/* painel aberto há dias, de antes de uma atualização: não salva, para não apagar campos que ele não conhece.
   Toda mudança de campo sobe "versao" em dados.js; o painel novo grava esse número junto com os dados */
const ANTIGO="O painel foi atualizado. Feche esta página e abra de novo daqui a alguns minutos.";
let versao=null, pendente=false, enviando=false, envioT, msgSalvo="Salvo", fotosVelhas=new Set();
const estadoSalvo = t => {$("salvo").hidden=!t;$("salvo").textContent=t||""};
function grava(msg="Salvo"){
  if(MODO_DEMO){
    if(!salvaLoja(D)){aviso("Não deu para salvar: acabou o espaço deste aparelho. Use fotos menores.",true);return false}
    aviso(msg);return true;
  }
  mudancas++;pendente=true;msgSalvo=msg;clearTimeout(envioT);envioT=setTimeout(envia,500);return true;
}
async function envia(){
  clearTimeout(envioT);
  if(enviando||!pendente)return;
  enviando=true;pendente=false;
  const {salvoEm,...dados}=D;dados.versao=LOJA_PADRAO.versao;
  let r;try{r=await sb.from("loja").update({dados}).eq("id",1).eq("atualizado_em",versao).select("atualizado_em")}catch(e){r={error:e}}
  enviando=false;
  if(r.error){
    pendente=true;
    if(r.status===401||r.status===403||/JWT|PGRST30/i.test((r.error.code||"")+(r.error.message||""))){estadoSalvo("Sua entrada no painel expirou. Entre de novo para salvar as últimas mudanças.");mostraEntrar("Entre de novo para salvar as últimas mudanças.");return}
    estadoSalvo("Mudanças ainda não salvas: sem conexão com o banco. Tentando de novo…");envioT=setTimeout(envia,5000);return;
  }
  if(!r.data.length){   // outra pessoa salvou depois que este painel abriu
    try{await recarrega()}catch(e){if(e.antigo){mostraEntrar(ANTIGO);return}pendente=true;estadoSalvo("Mudanças ainda não salvas: sem conexão com o banco. Tentando de novo…");envioT=setTimeout(envia,5000);return}
    aviso("Outra pessoa salvou o painel ao mesmo tempo. Carreguei a versão mais nova: confira e refaça sua última mudança, se precisar.",true);return;
  }
  versao=r.data[0].atualizado_em;estadoSalvo("");
  if(pendente){envia();return}
  aviso(msgSalvo);apagaFotosVelhas();
}
/* soSeParado: na recarga ao voltar para a aba, se o dono mudou algo enquanto o banco respondia, vale a mudança dele */
let mudancas=0;
async function recarrega(soSeParado=false){
  const antes=mudancas;
  const [r]=await Promise.all([sb.from("loja").select("dados,atualizado_em").eq("id",1).single(),lojaDoBanco()]);   // lojaDoBanco acerta o relógio pelo servidor
  if(r.error)throw r.error;
  if((r.data.dados?.versao||1)>LOJA_PADRAO.versao)throw Object.assign(new Error("painel antigo"),{antigo:true});
  if(soSeParado&&(mudancas!==antes||ocupado()))return;
  D={...r.data.dados,...juntaLoja(LOJA_PADRAO,r.data.dados)};versao=r.data.atualizado_em;
  if(!$("painel").hidden)desenhaTudo();
}
addEventListener("online",()=>{if(pendente)envia()});
addEventListener("beforeunload",e=>{if(pendente||enviando){e.preventDefault();e.returnValue=""}});
/* voltou para o painel depois de um tempo: pega o que outra pessoa possa ter mudado */
const ocupado=()=>pendente||enviando||$("painel").hidden||$("editor").open||!!document.querySelector("dialog[open]")||!!document.activeElement?.matches("textarea,input:not([type=radio]):not([type=checkbox])");   // nem no meio de um texto sendo digitado
document.addEventListener("visibilitychange",()=>{if(!MODO_DEMO&&!document.hidden&&versao&&!ocupado())recarrega(true).catch(e=>{if(e.antigo)mostraEntrar(ANTIGO)})});

/* fotos: vão para a pasta "fotos" do Supabase; no cardápio fica só o endereço */
async function sobeFoto(dataUrl){
  const blob=await (await fetch(dataUrl)).blob(),ext=blob.type==="image/webp"?"webp":"jpg";
  const id=crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2,10);   // randomUUID só existe em https ou localhost
  const nome=`${id}.${ext}`;
  const {error}=await sb.storage.from("fotos").upload(nome,blob,{contentType:blob.type,cacheControl:"31536000"});
  return error?null:PASTA_FOTOS+nome;
}
function apagaFotosVelhas(){   // só depois de salvar: foto trocada ou de produto excluído, que mais nada usa
  if(!fotosVelhas.size)return;const tudo=JSON.stringify(D);
  const nomes=[...fotosVelhas].filter(u=>u.startsWith(PASTA_FOTOS)&&!tudo.includes(u)).map(u=>u.slice(PASTA_FOTOS.length));
  fotosVelhas.clear();if(nomes.length)sb.storage.from("fotos").remove(nomes).catch(()=>{});
}

/* pergunta dentro do painel (o confirm() do navegador some em alguns lugares) */
function pergunta(texto,sim="Confirmar",perigo=false){return new Promise(r=>{
  const d=$("pergunta");$("pgTexto").textContent=texto;$("pgSim").textContent=sim;$("pgSim").className="bt prim cheio"+(perigo?" perigo":"");
  let feito=false;const fim=v=>{if(feito)return;feito=true;if(d.open)d.close();r(v)};
  const abriu=performance.now(),toca=v=>{if(performance.now()-abriu>400)fim(v)};   // o segundo toque de um toque duplo não responde a pergunta
  $("pgSim").onclick=()=>toca(true);$("pgNao").onclick=()=>toca(false);d.onclose=()=>fim(false);
  d.onclick=e=>{if(e.target===d)toca(false)};d.showModal();$("pgNao").focus()})}

/* preço muito longe do atual costuma ser vírgula no lugar errado: pergunta antes de salvar. pares: [tamanho, antes, depois] */
async function confirmaPreco(nome,pares){
  const fora=pares.filter(([,a,d])=>a>0&&d>0&&(d>a*2||d<a/2));
  return !fora.length||pergunta(`${nome}: ${fora.map(([t,a,d])=>`${t?t+" ":""}de ${brl(a)} para ${brl(d)}`).join(", ")}. O preço está certo?`,"Está certo");
}
/* sair de um editor pelo X, pelo Esc ou pelo voltar do celular: com mudança não salva, pergunta antes */
const editou={};
function cuidaSaida(id,fecha){
  const d=$(id),sai=async()=>{if(!editou[id]||await pergunta("Sair sem salvar as mudanças?","Sair sem salvar",true))d.close()};
  ["input","change"].forEach(v=>d.addEventListener(v,()=>editou[id]=true));
  $(fecha).onclick=sai;d.addEventListener("cancel",e=>{   // e.target: desistir de escolher a foto também dispara "cancel"
    if(e.target!==d||!editou[id])return;
    if(e.cancelable){e.preventDefault();sai()}else setTimeout(()=>{if(!d.open&&!$("painel").hidden){d.showModal();sai()}});   // Esc repetido: o navegador fecha à força, então reabre e pergunta
  });
}

/* ---------- entrar e sair ---------- */
const sessao={tem:()=>{try{return !!sessionStorage.getItem("ddm.painel")}catch(e){return false}},poe:v=>{try{v?sessionStorage.setItem("ddm.painel","1"):sessionStorage.removeItem("ddm.painel")}catch(e){}}};
function mostraPainel(){$("entrar").hidden=true;$("painel").hidden=false;$("demo").hidden=!MODO_DEMO;$("trocaSenha").hidden=MODO_DEMO;desenhaTudo();vaiAba(location.hash.slice(1)||"loja")}
function mostraEntrar(erro){
  document.querySelectorAll("dialog[open]").forEach(d=>d.close());
  $("painel").hidden=true;$("entrar").hidden=false;erroEntrar(erro);
}
const erroEntrar = t => {$("eErro").hidden=!t;$("eErro").textContent=t||"";$("eBotao").disabled=false;$("eBotao").textContent="Entrar"};
/* já tem alguém logado neste aparelho: confere se é dono e carrega os dados do banco */
async function abreComSessao(){
  const {data:{session}}=await sb.auth.getSession();
  if(!session){mostraEntrar();return}
  try{
    const {data,error}=await sb.from("donos").select("email").limit(1);if(error)throw error;
    if(!data.length){await sb.auth.signOut();mostraEntrar("Esse e-mail não tem acesso ao painel. Peça a quem cuida do site para liberar.");return}
    if(!pendente)await recarrega();   // com mudanças ainda não salvas (entrada expirou), fica com elas
  }catch(e){mostraEntrar(e.antigo?ANTIGO:"Não deu para falar com o banco de dados. Confira a internet e tente de novo.");return}
  $("sair").title=session.user.email;mostraPainel();erroEntrar("");if(pendente)envia();
}
$("eOlho").onclick=()=>{const v=$("eSenha").type==="password";$("eSenha").type=v?"text":"password";$("eOlho").textContent=v?"Esconder":"Mostrar";$("eOlho").setAttribute("aria-label",v?"Esconder a senha":"Mostrar a senha");$("eOlho").setAttribute("aria-pressed",v);$("eSenha").focus()};
$("fEntrar").onsubmit=async e=>{
  e.preventDefault();
  if(MODO_DEMO){sessao.poe(true);mostraPainel();return}
  const email=$("eEmail").value.trim().toLowerCase(),senha=$("eSenha").value;
  if(!email||!senha){erroEntrar("Coloque o e-mail e a senha.");(!email?$("eEmail"):$("eSenha")).focus();return}
  $("eBotao").disabled=true;$("eBotao").textContent="Entrando…";$("eErro").hidden=true;
  let r;try{r=await sb.auth.signInWithPassword({email,password:senha})}catch(x){r={error:x}}
  if(r.error){erroEntrar(/invalid/i.test(r.error.code||r.error.message||"")?"E-mail ou senha errados.":"Não deu para entrar agora. Confira a internet e tente de novo.");return}
  $("eSenha").value="";await abreComSessao();
};
$("sair").onclick=async()=>{
  if(!MODO_DEMO&&(pendente||enviando)){   // salva o que falta antes de sair
    aviso("Salvando as últimas mudanças…");if(!enviando)await envia();
    for(let i=0;i<100&&enviando;i++)await new Promise(r=>setTimeout(r,100));
    if(pendente||enviando){aviso("Ainda não deu para salvar. Confira a internet antes de sair.",true);return}
  }
  sessao.poe(false);if(sb)await sb.auth.signOut().catch(()=>{});
  try{localStorage.removeItem(CHAVE_SESSAO)}catch(e){}   // sem internet, a biblioteca não apaga a entrada deste aparelho
  mostraEntrar();history.replaceState(null,"",location.pathname);
};


/* ---------- trocar senha (só com o banco) ---------- */
const erroSenha = t => {$("snErro").hidden=!t;$("snErro").textContent=t||""};
$("trocaSenha").onclick=async()=>{
  const {data:{session}}=await sb.auth.getSession();
  $("snEmail").value=session?.user.email||"";   // ajuda o gerenciador de senhas a guardar a nova
  $("snNova").value=$("snRepete").value="";erroSenha("");["snNova","snRepete"].forEach(i=>$(i).removeAttribute("aria-invalid"));
  $("senha").showModal();$("snNova").focus();
};
$("snFecha").onclick=$("snCancela").onclick=()=>$("senha").close();
$("senha").addEventListener("click",e=>{if(e.target===$("senha"))$("senha").close()});
$("fSenha").onsubmit=async e=>{
  e.preventDefault();
  const nova=$("snNova").value,repete=$("snRepete").value,marca=(id,r)=>$(id).setAttribute("aria-invalid",r);
  marca("snNova",nova.length<8);marca("snRepete",nova.length>=8&&repete!==nova);
  if(nova.length<8){erroSenha("A senha precisa ter pelo menos 8 letras, números ou símbolos.");$("snNova").focus();return}
  if(repete!==nova){erroSenha("As duas senhas não são iguais.");$("snRepete").focus();return}
  const b=$("snSalva");b.disabled=true;b.textContent="Trocando…";erroSenha("");
  let r;try{r=await sb.auth.updateUser({password:nova})}catch(x){r={error:x}}
  b.disabled=false;b.textContent="Trocar senha";
  if(r.error){
    const c=r.error.code||"",m=r.error.message||"";
    erroSenha(c==="same_password"||/different from the old/i.test(m)?"Essa já é a sua senha. Escolha outra.":
      c==="weak_password"||/weak|least|characters/i.test(m)?"Essa senha é fraca demais. Use uma mais longa, misturando letras e números.":
      c==="reauthentication_needed"||/reauthenticat/i.test(m)?"Por segurança, saia e entre de novo no painel antes de trocar a senha.":
      /session|JWT|401/i.test(c+m)?"Sua entrada no painel expirou. Saia, entre de novo e tente outra vez.":
      "Não deu para trocar a senha agora. Confira a internet e tente de novo.");
    return;
  }
  $("snNova").value=$("snRepete").value="";$("senha").close();aviso("Senha trocada");
};
/* ---------- abas ---------- */
const ABAS=["loja","prod","ent","aj"];
function vaiAba(a){
  pintaFalta();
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
  const s=D.status, est=estadoLoja(D), t=textoEstado(est,D), hoje=isoDia(agoraLoja());
  $("status").classList.toggle("fechado",!est.aberto);
  $("stTitulo").textContent=t.titulo;$("stDetalhe").textContent=t.detalhe;
  const B=$("stBotao");
  if(s.modo!=="horario"){B.textContent=est.aberto?"Fechar a loja":"Abrir a loja";B.onclick=()=>{s.aberto=!est.aberto;grava(s.aberto?"Loja aberta":"Loja fechada");pintaStatus()}}
  else{B.textContent=est.aberto?"Fechar por hoje":"Abrir hoje";B.onclick=()=>{s.excecao={data:hoje,aberto:!est.aberto};grava(est.aberto?"Fechada até amanhã":"Aberta hoje");pintaStatus()}}
  const E=$("stExcecao"),ex=s.modo==="horario"&&s.excecao&&s.excecao.data===hoje;E.hidden=!ex;
  if(ex){E.replaceChildren(el("span",{textContent:s.excecao.aberto?"Hoje a loja fica aberta fora do horário.":"Hoje a loja fica fechada o dia todo."}),el("button",{type:"button",textContent:"Voltar ao horário normal",onclick:()=>{s.excecao=null;grava();pintaStatus()}}))}
}
/* 5544991234567 → (44) 99123-4567 */
const fmtZap=z=>{const d=z.startsWith("55")&&z.length>=12?z.slice(2):z,m=/^(\d{2})(\d{4,5})(\d{4})$/.exec(d);return m?`(${m[1]}) ${m[2]}-${m[3]}`:d};
/* dados que o cliente vê e ainda estão vazios: aparecem na primeira aba, com um toque para ir ao campo */
function pintaFalta(){
  const f=[!D.whatsapp&&["WhatsApp","aj","ajZap"],!D.empresa.cnpj&&["CNPJ","aj","ajCnpj"],!D.empresa.contato&&["Contato","aj","ajContato"],D.entrega.retirada&&!D.entrega.endRetirada&&["Endereço de retirada","ent","enRetEnd"]].filter(Boolean);
  $("falta").hidden=!f.length;
  $("faltaLista").replaceChildren(...f.map(([n,a,id])=>el("button",{type:"button",className:"bt leve peq",textContent:n,onclick:()=>{vaiAba(a);$(id).scrollIntoView({block:"center"});$(id).focus({preventScroll:true})}})));
}
function desenhaLoja(){
  pintaFalta();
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
const CAT={combos:{novo:"Novo combo",nome:"combo",ajuda:"Cada combo tem 5 marmitas, em P, M e G."},pratos:{novo:"Novo prato",nome:"prato",ajuda:"Pratos da casa. Cada um com os tamanhos que tiver."},pronta:{novo:"Novo item",nome:"item",ajuda:"Congelados que chegam no mesmo dia. Só aparecem com a loja aberta."},monte:{ajuda:"O cliente escolhe tamanho, carboidrato, proteína e extras. Item oculto some do site, mas fica guardado aqui."}};
let cat="combos";
document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{cat=b.dataset.cat;document.querySelectorAll(".seg button").forEach(x=>x.setAttribute("aria-selected",x===b));desenhaProdutos()});
const resumoPreco=p=>p.preco&&typeof p.preco==="object"?["P","M","G"].filter(t=>p.preco[t]>0).map((t,_,a)=>`${a.length>1?t+" ":""}${brl(+p.preco[t]).replace(",00","")}`).join(" · "):p.preco>0?brl(+p.preco):"Sem preço";
function desenhaProdutos(){
  const monte=cat==="monte";$("produtos").hidden=$("novo").hidden=monte;$("monte").hidden=!monte;$("prodAjuda").textContent=CAT[cat].ajuda;
  if(monte){desenhaMonte();return}
  const lista=D[cat],U=$("produtos");$("novo").querySelector("span").textContent=CAT[cat].novo;
  U.replaceChildren(...lista.map((p,i)=>{
    const f=fotoAdm(p.img),mini=f?el("img",{className:"mini",src:f,width:56,height:56,alt:"",loading:"lazy"}):el("span",{className:"mini",innerHTML:ic("foto")});
    const ed=el("button",{type:"button",className:"edita",onclick:()=>abreEditor(i)},el("b",{textContent:p.n}),el("span",{className:"num",textContent:resumoPreco(p)}),p.oculto||p.esgotado?el("em",{textContent:p.oculto?"Oculto no site":"Indisponível"}):null);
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
let edIdx=null, edAlvo=null, edImg=null, edVez=0;   // edAlvo e edVez: qual produto e qual abertura do editor, para nada ser salvo em cima de outro
const mostra=(id,v)=>$(id).hidden=!v;
/* a lista pode ser recarregada do banco com um editor aberto ou uma foto a caminho: acha de novo o item igual. -1 = mudou de verdade */
const cara=x=>JSON.stringify(x,(k,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);
const onde=(l,x)=>{const i=l.indexOf(x);return i<0?l.findIndex(y=>cara(y)===cara(x)):i};
const mudouFora=n=>aviso(`“${n}” mudou em outro lugar. Feche e abra de novo.`,true);
const achaEd=()=>{if(!edAlvo)return true;const i=onde(D[cat],edAlvo);if(i<0){mudouFora(edAlvo.n);return false}edAlvo=D[cat][edIdx=i];return true};
const achaEm=()=>{if(!emAlvo)return true;const i=onde(D.monte[emK],emAlvo);if(i<0){mudouFora(emAlvo[0]);return false}emAlvo=D.monte[emK][emIdx=i];return true};
function abreEditor(i){
  edIdx=i;const novo=i==null,p=novo?{n:"",preco:cat==="pronta"?0:{P:"",M:"",G:""},itens:["","","","",""],kcal:{}}:D[cat][i];
  $("edTitulo").textContent=novo?CAT[cat].novo:`Editar ${CAT[cat].nome}`;
  edImg=p.img||null;pintaFoto();
  $("edNome").value=p.n||"";$("edDesc").value=p.d||"";
  const combo=cat==="combos",pronta=cat==="pronta";
  mostra("edDescL",true);mostra("edPrecoDica",cat==="pratos");mostra("edItensF",combo);mostra("edKcalF",!pronta);mostra("edFichaF",!pronta);mostra("edMarmitaF",pronta);mostra("edEsgotadoL",pronta);$("edEsgotado").checked=pronta&&!!p.esgotado;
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
  edAlvo=novo?null:p;edVez++;editou.editor=false;$("editor").showModal();$("fEditor").scrollTop=0;
}
function pintaFoto(){const f=fotoAdm(edImg);$("edFoto").innerHTML=f?"":ic("foto");if(f)$("edFoto").append(el("img",{src:f,alt:"Foto do produto"}));$("edSemFoto").hidden=!edImg}
$("edSemFoto").onclick=()=>{edImg=null;editou.editor=true;pintaFoto()};
cuidaSaida("editor","edFecha");
async function reduzFoto(input){   // reduz no próprio aparelho antes de guardar, para o site continuar leve; null se não deu
  const f=input.files[0];input.value="";if(!f)return null;
  try{
    const bmp=await createImageBitmap(f,{imageOrientation:"from-image"}),max=900,k=Math.min(1,max/Math.max(bmp.width,bmp.height));
    const c=el("canvas",{width:Math.round(bmp.width*k),height:Math.round(bmp.height*k)});c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
    let url=c.toDataURL("image/webp",.78);if(!url.startsWith("data:image/webp"))url=c.toDataURL("image/jpeg",.8);
    aviso(`Foto pronta (${Math.round(url.length*.75/1024)} KB)`);return url;
  }catch(e){aviso("Não deu para abrir essa foto. Tente outra.",true);return null}
}
$("edArquivo").onchange=async()=>{const u=await reduzFoto($("edArquivo"));if(u){edImg=u;pintaFoto()}};
function leEditor(){
  const pronta=cat==="pronta",combo=cat==="combos",nome=semTags($("edNome").value).trim().replace(/\s+/g," ");let ok=true,primeiro=null;
  const marca=(id,ruim)=>{$(id).setAttribute("aria-invalid",ruim);if(ruim){ok=false;primeiro??=$(id)}};
  const repetido=D[cat].some((p,i)=>i!==edIdx&&p.n.toLowerCase()===nome.toLowerCase());
  marca("edNome",!nome||repetido);$("edNomeErro").hidden=!(!nome||repetido);$("edNomeErro").textContent=!nome?"Coloque o nome.":"Já existe um com esse nome.";
  let itens=[];
  if(combo){const xs=[...$("edItens").querySelectorAll("input")];itens=xs.map(x=>x.value.trim().replace(/\s+/g," "));
    let ruim=false;xs.forEach((x,k)=>{const r=!/^\S.* com \S/i.test(itens[k]);x.setAttribute("aria-invalid",r);if(r){ruim=true;primeiro??=x}});if(ruim)ok=false;$("edItensErro").hidden=!ruim;
    itens=itens.map(t=>t.replace(/ com /i," com ").replace(/^./,c=>c.toUpperCase()))}
  let preco;
  const semPreco=pronta&&$("edEsgotado").checked&&!$("edPU").value.trim();   // indisponível pode ficar sem preço
  if(pronta){preco=semPreco?undefined:num($("edPU").value);marca("edPU",!semPreco&&!(preco>0))}
  else{preco={};const um=cat==="pratos";["P","M","G"].forEach(t=>{const s=$("edP"+t).value.trim(),v=num(s);if(um&&!s){marca("edP"+t,false);return}preco[t]=v;marca("edP"+t,!(v>0))});if(um&&!Object.keys(preco).length)marca("edPM",true)}
  $("edPrecoErro").hidden=pronta?semPreco||preco>0:Object.keys(preco).length>0&&Object.values(preco).every(v=>v>0);
  if(!ok){primeiro?.focus();return null}
  const antigo=edIdx==null?{}:D[cat][edIdx],p={...antigo,n:nome,preco};if(semPreco)delete p.preco;
  if(edImg)p.img=edImg;else delete p.img;
  p.d=$("edDesc").value.replace(/[<>]/g,"").trim();
  if(combo)p.itens=itens;
  if(!pronta){const k={};["P","M","G"].forEach(t=>{const v=$("edK"+t).value.replace(/[<>]/g,"").trim();if(v)k[t]=/kcal/i.test(v)?v:v+" kcal"});p.kcal=k}   // combos e pratos
  if(!pronta){const pr=$("edProt").value.trim(),rs=[...$("edRestr").querySelectorAll("input:checked")].map(x=>x.value);
    if(pr)p.prot=pr;else delete p.prot;if(rs.length)p.restr=rs;else delete p.restr;if($("edTop").checked)p.top=true;else delete p.top}
  delete p.doce;if(pronta&&document.querySelector("[name=edMarmita]:checked")?.value==="nao")p.naoMarmita=true;else delete p.naoMarmita;
  if(pronta&&$("edEsgotado").checked)p.esgotado=true;else delete p.esgotado;
  if($("edMostra").checked)delete p.oculto;else p.oculto=true;
  return p;
}
$("edSalva").onclick=async()=>{
  if(!achaEd())return;
  const p=leEditor();if(!p)return;
  /* guarda qual produto é: a foto pode demorar, e nesse tempo dá para fechar esta janela e abrir outra */
  const c=cat,antes=edAlvo,vez=edVez,aberto=()=>vez===edVez&&$("editor").open;
  if(antes&&!await confirmaPreco(p.n,c==="pronta"?[["",antes.preco,p.preco]]:Object.keys(p.preco).map(t=>[t,antes.preco?.[t],p.preco[t]])))return;
  editou.editor=false;
  if(!MODO_DEMO&&p.img&&p.img.startsWith("data:")){   // foto nova: envia antes de salvar o produto
    const b=$("edSalva"),txt=b.textContent;b.disabled=true;b.textContent="Enviando a foto…";
    const url=await sobeFoto(p.img).catch(()=>null);b.disabled=false;b.textContent=txt;
    if(!url){if(aberto())editou.editor=true;aviso(aberto()?"Não deu para enviar a foto. Confira a internet e tente de novo.":`A foto não subiu, e “${p.n}” não foi salvo. Tente de novo.`,true);return}
    p.img=url;if(aberto())edImg=url;
  }
  const i=antes?onde(D[c],antes):-1;
  if(antes&&i<0){if(aberto())editou.editor=true;mudouFora(p.n);return}
  if(antes?.img&&antes.img!==p.img)fotosVelhas.add(antes.img);
  if(antes)D[c][i]=p;else D[c].push(p);
  if(!grava(antes?"Salvo":`${p.n} criado`)){if(antes)D[c][i]=antes;else D[c].pop();return}
  if(aberto())$("editor").close();desenhaProdutos();
};
$("edApaga").onclick=async()=>{
  if(!achaEd())return;
  const p=D[cat][edIdx];if(!await pergunta(`Excluir “${p.n}”? Se quiser só tirar do site por um tempo, desligue “Mostrar no site”.`,"Excluir",true)||!achaEd())return;
  if(p.img)fotosVelhas.add(p.img);
  D[cat].splice(edIdx,1);grava(`${p.n} excluído`);$("editor").close();desenhaProdutos();
};


/* ======================= MONTE A SUA ======================= */
/* carboidrato [nome, foto, acréscimo], proteína [nome, foto, tipo], extra [nome, preço]; true no fim = oculto no site */
const TIPOS={frango:"Frango",carne:"Carne",suino:"Suíno",tilapia:"Peixe",vegetal:"Vegetal"};
const MONTE={carbos:{novo:"Novo carboidrato",nome:"carboidrato",foto:true},prots:{novo:"Nova proteína",nome:"proteína",foto:true},extras:{novo:"Novo extra",nome:"extra",foto:false}};
const ocultoM=(k,x)=>x[k==="extras"?2:3]===true;
/* calorias de cada ingrediente: carbo e proteína a cada 100 g, extra e legumes pela porção (o site soma pelo tamanho) */
const chaveK=(k,n)=>({carbos:"c:",prots:"p:",extras:"e:"})[k]+n;
const kc=()=>D.monte.kcal||(D.monte.kcal={});
const leKcal=t=>{t=String(t).trim();if(t==="")return null;const v=Math.round(num(t));return v===0?null:v>0&&v<=5000?v:NaN};   // null = sem valor, NaN = inválido
const detalheM=(k,x)=>(k==="carbos"?(x[2]?"+ "+brl(x[2]):"Incluso"):k==="prots"?(TIPOS[x[2]]||x[2]):"+ "+brl(x[1]))+" · "+(kc()[chaveK(k,x[0])]?kc()[chaveK(k,x[0])]+(k==="extras"?" kcal":" kcal/100 g"):"sem kcal");
function desenhaMonte(){
  const cx=$("mCxPreco"),cxVolta=()=>cx.value=fmtNum(D.monte.carboExtra||0);cxVolta();
  cx.onchange=async()=>{const v=num(cx.value);if(!(v>=0&&v<1000)){aviso("Coloque um valor de 0 em diante",true);cxVolta();return}if(!await confirmaPreco("Carbo extra",[["",D.monte.carboExtra,v]])){cxVolta();return}D.monte.carboExtra=v;cxVolta();grava()};
  const lg=$("mLegKcal");lg.value=kc().legumes||"";
  lg.onchange=()=>{const v=leKcal(lg.value);if(Number.isNaN(v)){aviso("Coloque um número de 1 a 5000, ou deixe vazio",true);lg.value=kc().legumes||"";return}if(v)kc().legumes=v;else delete kc().legumes;lg.value=v||"";grava()};
  const M=D.monte;
  $("mPrecos").replaceChildren(el("div",{className:"mlinha mcab"},el("span"),...["P","M","G"].map(t=>el("span",{textContent:t}))),
    ...Object.keys(TIPOS).filter(t=>Array.isArray(M.precos[t])).map(t=>el("div",{className:"mlinha"},el("b",{textContent:TIPOS[t]}),...["P","M","G"].map((tm,i)=>{
      const x=el("input",{type:"text",inputMode:"decimal",value:fmtNum(M.precos[t][i])});x.setAttribute("aria-label",`${TIPOS[t]}, tamanho ${tm}`);
      x.onchange=async()=>{const v=num(x.value),a=M.precos[t][i];if(!(v>0&&v<1000)){aviso("Coloque um preço maior que zero",true);x.value=fmtNum(a);return}if(!await confirmaPreco(`${TIPOS[t]}, tamanho ${tm}`,[["",a,v]])){x.value=fmtNum(a);return}D.monte.precos[t][i]=v;x.value=fmtNum(v);if(D.monte!==M)desenhaMonte();grava()};
      return x}))));
  $("mProtExtra").replaceChildren(...Object.keys(TIPOS).filter(t=>t in M.protExtra).map(t=>{
    const x=el("input",{type:"text",inputMode:"decimal",value:fmtNum(M.protExtra[t])});
    x.onchange=async()=>{const v=x.value.trim()?num(x.value):0,a=M.protExtra[t];if(!(v>=0&&v<1000)){aviso("Coloque um valor de 0 em diante",true);x.value=fmtNum(a);return}if(!await confirmaPreco(`${TIPOS[t]} a mais`,[["",a,v]])){x.value=fmtNum(a);return}D.monte.protExtra[t]=v;x.value=fmtNum(v);if(D.monte!==M)desenhaMonte();grava()};
    return el("label",{className:"mlinha"},el("b",{textContent:TIPOS[t]}),x)}));
  $("mDescLeg").value=M.desc.legumes||"";$("mDescLeg").onchange=()=>{M.desc.legumes=limpaDesc($("mDescLeg").value);grava()};
  for(const k of Object.keys(MONTE)){
    const l=M[k],U=$("m-"+k);
    U.replaceChildren(...l.map((x,i)=>{
      const f=MONTE[k].foto&&fotoAdm(x[1]),mini=!MONTE[k].foto?null:f?el("img",{className:"mini",src:f,width:56,height:56,alt:"",loading:"lazy"}):el("span",{className:"mini",innerHTML:ic("foto")});
      const ed=el("button",{type:"button",className:"edita",onclick:()=>abreM(k,i)},el("b",{textContent:x[0]}),el("span",{className:"num",textContent:detalheM(k,x)}),ocultoM(k,x)?el("em",{textContent:"Oculto no site"}):null);
      ed.setAttribute("aria-label",`Editar ${x[0]}`);
      const sobe=el("button",{type:"button",innerHTML:ic("sobe"),disabled:i===0,onclick:()=>moveM(k,i,-1)}),desce=el("button",{type:"button",innerHTML:ic("desce"),disabled:i===l.length-1,onclick:()=>moveM(k,i,1)});
      sobe.setAttribute("aria-label",`Subir ${x[0]}`);desce.setAttribute("aria-label",`Descer ${x[0]}`);
      return el("li",{className:[ocultoM(k,x)?"oculto":"",mini?"":"sem-mini"].join(" ").trim()},mini,ed,el("div",{className:"ordem"},sobe,desce))}));
    if(!l.length)U.append(el("li",{className:"sem-mini"},el("span",{className:"nota",textContent:"Nenhum ainda."})));
  }
}
const limpaDesc=s=>s.replace(/[<>]/g,"").trim().replace(/\s+/g," ");
function moveM(k,i,d){const l=D.monte[k],[x]=l.splice(i,1);l.splice(i+d,0,x);grava("Ordem salva");desenhaMonte();$("m-"+k).children[i+d]?.querySelectorAll(".ordem button")[d<0?0:1]?.focus()}
Object.keys(MONTE).forEach(k=>$("mNovo-"+k).onclick=()=>abreM(k,null));
$("emTipo").replaceChildren(...Object.entries(TIPOS).map(([v,t])=>el("option",{value:v,textContent:t})));
let emK=null,emIdx=null,emAlvo=null,emImg=null,emVez=0;
function pintaFotoM(){const f=fotoAdm(emImg);$("emFoto").innerHTML=f?"":ic("foto");if(f)$("emFoto").append(el("img",{src:f,alt:"Foto"}));$("emSemFoto").hidden=!emImg}
function abreM(k,i){
  emK=k;emIdx=i;const novo=i==null,x=novo?null:D.monte[k][i],cfg=MONTE[k];
  $("emTitulo").textContent=novo?cfg.novo:`Editar ${cfg.nome}`;
  mostra("emFotoF",cfg.foto);emImg=cfg.foto&&x?x[1]||null:null;pintaFotoM();
  $("emNome").value=x?x[0]:"";
  mostra("emPrecoL",k!=="prots");$("emPrecoR").innerHTML=k==="carbos"?"Acréscimo (R$) <small>0 = incluso no preço da marmita</small>":"Preço (R$)";
  $("emPreco").value=k==="carbos"?fmtNum(x?x[2]:0):k==="extras"?fmtNum(x?x[1]:""):"";
  mostra("emTipoL",k==="prots");$("emTipo").value=k==="prots"&&x?x[2]:"frango";
  mostra("emDescL",k!=="extras");$("emDesc").value=x?D.monte.desc[chaveNome(x[0])]||"":"";
  $("emMostra").checked=!x||!ocultoM(k,x);$("emApaga").hidden=novo;
  $("emKcalR").innerHTML=k==="extras"?"Calorias da porção (kcal) <small>opcional</small>":"Calorias a cada 100 g (kcal) <small>opcional; o site calcula pelo tamanho</small>";
  $("emKcal").value=x?kc()[chaveK(k,x[0])]||"":"";$("emKcal").removeAttribute("aria-invalid");$("emKcalErro").hidden=true;
  ["emNome","emPreco"].forEach(id=>$(id).removeAttribute("aria-invalid"));["emNomeErro","emPrecoErro"].forEach(id=>$(id).hidden=true);
  emAlvo=x;emVez++;editou.edM=false;$("edM").showModal();$("fEdM").scrollTop=0;
}
const visiveisM=(k,fora)=>D.monte[k].filter((x,i)=>i!==fora&&!ocultoM(k,x)).length;
cuidaSaida("edM","emFecha");
$("emArquivo").onchange=async()=>{const u=await reduzFoto($("emArquivo"));if(u){emImg=u;pintaFotoM()}};
$("emSemFoto").onclick=()=>{emImg=null;editou.edM=true;pintaFotoM()};
$("emSalva").onclick=async()=>{
  if(!achaEm())return;
  const k=emK,nome=nomeMonte($("emNome").value),cfg=MONTE[k];let l=D.monte[k];
  const repetido=l.some((x,i)=>i!==emIdx&&x[0].toLowerCase()===nome.toLowerCase())||(k==="extras"&&/^carbo extra/i.test(nome));
  $("emNome").setAttribute("aria-invalid",!nome||repetido);$("emNomeErro").hidden=!!nome&&!repetido;$("emNomeErro").textContent=!nome?"Coloque o nome.":k==="extras"&&/^carbo extra/i.test(nome)?"O carbo extra tem campo próprio, no alto desta tela.":"Já existe um com esse nome.";
  let preco=0;
  if(k!=="prots"){const t=$("emPreco").value.trim();preco=t===""&&k==="carbos"?0:num(t);const ruim=!(preco>=0&&preco<1000);$("emPreco").setAttribute("aria-invalid",ruim);$("emPrecoErro").hidden=!ruim;if(ruim&&nome&&!repetido){$("emPreco").focus();return}}
  if(!nome||repetido){$("emNome").focus();return}
  const kv=leKcal($("emKcal").value);$("emKcal").setAttribute("aria-invalid",Number.isNaN(kv));$("emKcalErro").hidden=!Number.isNaN(kv);if(Number.isNaN(kv)){$("emKcal").focus();return}
  const mostraSite=$("emMostra").checked;
  if(!mostraSite&&k!=="extras"&&!visiveisM(k,emIdx)){aviso(`Deixe pelo menos um ${cfg.nome} no site`,true);return}
  /* tudo o que está na tela é lido antes de esperar a foto (mesmo cuidado do editor de produtos) */
  const antes=emAlvo,vez=emVez,aberto=()=>vez===emVez&&$("edM").open;let img=emImg,tipo=$("emTipo").value,desc=limpaDesc($("emDesc").value);
  if(antes&&k!=="prots"&&!await confirmaPreco(nome,[["",k==="carbos"?antes[2]:antes[1],preco]]))return;
  editou.edM=false;
  if(!MODO_DEMO&&img&&img.startsWith("data:")){   // foto nova: envia antes de salvar
    const b=$("emSalva"),txt=b.textContent;b.disabled=true;b.textContent="Enviando a foto…";
    const url=await sobeFoto(img).catch(()=>null);b.disabled=false;b.textContent=txt;
    if(!url){if(aberto())editou.edM=true;aviso(aberto()?"Não deu para enviar a foto. Confira a internet e tente de novo.":`A foto não subiu, e “${nome}” não foi salvo. Tente de novo.`,true);return}
    img=url;if(aberto()){emImg=url;tipo=$("emTipo").value;desc=limpaDesc($("emDesc").value)}   // completou a descrição enquanto a foto subia: vale
  }
  const x=k==="carbos"?[nome,img||"",preco]:k==="prots"?[nome,img||"",tipo]:[nome,preco];if(!mostraSite)x.push(true);
  l=D.monte[k];const i=antes?onde(l,antes):-1;
  if(antes&&i<0){if(aberto())editou.edM=true;mudouFora(nome);return}
  if(cfg.foto&&antes?.[1]&&antes[1]!==x[1])fotosVelhas.add(antes[1]);
  const kAntes={...kc()};if(antes)delete kc()[chaveK(k,antes[0])];if(kv)kc()[chaveK(k,nome)]=kv;   // nome trocado leva as calorias junto
  if(antes)l[i]=x;else l.push(x);
  const descAntes={...D.monte.desc};
  if(k!=="extras"){const c=chaveNome(nome);if(antes&&chaveNome(antes[0])!==c)D.monte.desc[chaveNome(antes[0])]="";if(desc||c in D.monte.desc)D.monte.desc[c]=desc}   // a descrição acompanha o nome
  if(!grava(antes?"Salvo":`${nome} criado`)){D.monte.desc=descAntes;D.monte.kcal=kAntes;if(antes)l[i]=antes;else l.pop();return}
  if(aberto())$("edM").close();desenhaMonte();
};
$("emApaga").onclick=async()=>{
  if(!achaEm())return;
  const k=emK,x=D.monte[k][emIdx];
  if(k!=="extras"&&!ocultoM(k,x)&&!visiveisM(k,emIdx)){aviso(`Deixe pelo menos um ${MONTE[k].nome} no site`,true);return}
  if(!await pergunta(`Excluir “${x[0]}”? Se quiser só tirar do site por um tempo, desligue “Mostrar no site”.`,"Excluir",true)||!achaEm())return;
  if(MONTE[k].foto&&x[1])fotosVelhas.add(x[1]);
  delete kc()[chaveK(k,x[0])];D.monte[k].splice(emIdx,1);grava(`${x[0]} excluído`);$("edM").close();desenhaMonte();
};
/* ======================= ENTREGA ======================= */
function desenhaEntrega(){
  const e=D.entrega;e.dias=Array.isArray(e.dias)?e.dias:[];e.semEntrega=Array.isArray(e.semEntrega)?e.semEntrega:[];
  chipsDias($("enDias"),e.dias,()=>grava());
  const temCorte=minutos(e.corte)!=null;$("enTemCorte").checked=temCorte;$("enCorteL").hidden=!temCorte;$("enCorte").value=temCorte?e.corte:"18:00";
  $("enTemCorte").onchange=()=>{const on=$("enTemCorte").checked;$("enCorteL").hidden=!on;e.corte=on?$("enCorte").value||"18:00":"";grava()};
  $("enCorte").onchange=()=>{if($("enTemCorte").checked){e.corte=$("enCorte").value;grava()}};
  $("enData").min=isoDia(agoraLoja());
  const pintaDatas=()=>{const hoje=isoDia(agoraLoja());e.semEntrega=e.semEntrega.filter(d=>d>=hoje).sort();
    $("enDatas").replaceChildren(...e.semEntrega.map(d=>{const [a,m,di]=d.split("-").map(Number),x=el("button",{type:"button",innerHTML:ic("x"),onclick:()=>{e.semEntrega=e.semEntrega.filter(z=>z!==d);grava();pintaDatas()}});x.setAttribute("aria-label",`Tirar ${d}`);return el("li",{},fmtData.format(new Date(a,m-1,di)),x)}))};
  pintaDatas();
  $("enDataAdd").onclick=()=>{const v=$("enData").value;if(!v){aviso("Escolha a data",true);return}if(v<isoDia(agoraLoja())){aviso("Escolha uma data de hoje em diante",true);return}if(!e.semEntrega.includes(v))e.semEntrega.push(v);$("enData").value="";grava();pintaDatas()};
  const pintaHoras=()=>$("enHoras").replaceChildren(...e.horarios.map((h,i)=>{const x=el("button",{type:"button",innerHTML:ic("x"),onclick:()=>{if(e.horarios.length<2){aviso("Deixe pelo menos um horário",true);return}e.horarios.splice(i,1);grava();pintaHoras()}});x.setAttribute("aria-label",`Tirar ${h}`);return el("li",{},h,x)}));
  pintaHoras();
  $("enHoraAdd").onclick=()=>{const v=$("enHora").value.replace(/[<>"]/g,"").trim().replace(/\s+/g," ");if(!v){aviso("Escreva o horário",true);return}if(e.horarios.some(h=>h.toLowerCase()===v.toLowerCase())){aviso("Esse horário já está na lista",true);return}e.horarios.push(v);$("enHora").value="";grava();pintaHoras()};
  numero("enMaxDias",()=>e.maxDias,v=>e.maxDias=v,1,7);
  numero("enJanela",()=>e.janela,v=>e.janela=v,7,120);
  numero("enTaxa",()=>e.taxa,v=>e.taxa=v,0,500);
  const cidade=s=>s.replace(/[<>"|]/g,"").trim().replace(/\s+/g," ").slice(0,40);
  const pintaTaxas=()=>$("enTaxas").replaceChildren(...e.taxas.map(([c,v],i)=>{const x=el("button",{type:"button",innerHTML:ic("x"),onclick:()=>{e.taxas.splice(i,1);grava();pintaTaxas()}});x.setAttribute("aria-label",`Tirar ${c}`);return el("li",{},`${c}: ${brl(v)}`,x)}));
  pintaTaxas();
  $("enCidAdd").onclick=()=>{const c=cidade($("enCid").value),v=num($("enCidTaxa").value);
    if(!c){aviso("Escreva a cidade",true);$("enCid").focus();return}
    if(!(v>=0&&v<=500)){aviso("Coloque a taxa, de 0 a 500",true);$("enCidTaxa").focus();return}
    const i=e.taxas.findIndex(([x])=>x.toLowerCase()===c.toLowerCase());if(i>=0)e.taxas[i]=[e.taxas[i][0],v];else e.taxas.push([c,v]);
    $("enCid").value=$("enCidTaxa").value="";grava(i>=0?`Taxa de ${c} trocada`:`${c} adicionada`);pintaTaxas()};
  $("enRet").checked=e.retirada!==false;mostra("enRetEndL",$("enRet").checked);mostra("enRetNota",$("enRet").checked);
  $("enRet").onchange=()=>{e.retirada=$("enRet").checked;mostra("enRetEndL",e.retirada);mostra("enRetNota",e.retirada);grava()};
  $("enRetEnd").value=e.endRetirada||"";$("enRetEnd").onchange=()=>{e.endRetirada=$("enRetEnd").value.replace(/[<>]/g,"").trim().slice(0,200);$("enRetEnd").value=e.endRetirada;grava()};
}
function numero(id,le,poe,min,max,fator=1){   // campo numérico que salva ao sair, dentro dos limites
  const x=$(id);x.value=le()!=null?fmtNum(le()*fator):"";
  x.onchange=()=>{let v=num(x.value);if(isNaN(v)){x.value=fmtNum(le()*fator);return}v=Math.min(max,Math.max(min,v));x.value=fmtNum(v);poe(v/fator);grava()};
}

/* ======================= AJUSTES ======================= */
function desenhaAjustes(){
  const z=D.whatsapp||"";$("ajZap").value=fmtZap(z);$("ajZapVazio").hidden=!!z;
  $("ajZap").onchange=async()=>{const d=$("ajZap").value.replace(/\D/g,"").replace(/^0+/,"").replace(/^55(?=\d{10,11}$)/,"");const ok=!d||d.length===10||d.length===11;
    $("ajZap").setAttribute("aria-invalid",!ok);$("ajZapErro").hidden=ok;if(!ok)return;
    const novo=d?"55"+d:"",volta=()=>$("ajZap").value=fmtZap(D.whatsapp||"");if(novo===(D.whatsapp||"")){volta();return}
    if(!await pergunta(novo?`Todos os pedidos vão passar a chegar em ${fmtZap(novo).replace(" ","\u00a0")}. O número está certo?`:"Apagar o número? Os pedidos voltam para o número padrão do site.",novo?"Trocar número":"Apagar",true)){volta();return}
    D.whatsapp=novo;$("ajZap").value=fmtZap(D.whatsapp);$("ajZapVazio").hidden=!!d;grava(d?"WhatsApp salvo":"WhatsApp apagado")};
  [["ajNome","nome"],["ajCnpj","cnpj"],["ajContato","contato"]].forEach(([id,k])=>{$(id).value=D.empresa[k]||"";$(id).onchange=()=>{D.empresa[k]=$(id).value.trim();if(k==="nome"&&!D.empresa.nome){D.empresa.nome=LOJA_PADRAO.empresa.nome;$(id).value=D.empresa.nome}grava()}});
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
  numero("ajAPartir",()=>D.aPartir,v=>D.aPartir=v,0,1000);
  numero("ajMax",()=>li.maxPedido,v=>li.maxPedido=Math.round(v),1,5000);
  numero("ajQmax",()=>li.qmax,v=>li.qmax=Math.round(v),1,999);
  ["P","M","G"].forEach(t=>numero("ajG"+t,()=>D.porcao.gramas[t],v=>D.porcao.gramas[t]=Math.round(v),0,1000));
  numero("ajLeg",()=>D.porcao.legumes,v=>D.porcao.legumes=Math.round(v),0,1000);
  [["ajProvPratos","pratos"],["ajProvPronta","pronta"],["ajProvG","tamanhoG"]].forEach(([id,k])=>{$(id).checked=!!D.provisorio[k];$(id).onchange=()=>{D.provisorio[k]=$(id).checked;grava()}});
}
$("ajExporta").onclick=()=>{
  const {salvoEm,...dados}=D,b=new Blob([JSON.stringify(dados,null,2)],{type:"application/json"}),a=el("a",{href:URL.createObjectURL(b),download:`dias-de-marmita-dados-${isoDia(agoraLoja())}.json`});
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
  D=juntaLoja(LOJA_PADRAO,null);desenhaTudo();
  if(MODO_DEMO){apagaLojaSalva();aviso("Tudo voltou ao padrão")}else grava("Tudo voltou ao padrão");
};

function desenhaTudo(){desenhaLoja();desenhaProdutos();desenhaEntrega();desenhaAjustes()}

/* outro aparelho ou aba mudou os dados: recarrega */
addEventListener("storage",e=>{if(MODO_DEMO&&e.key===LOJA_CHAVE&&!$("painel").hidden&&!document.querySelector("dialog[open]")){D=juntaLoja(LOJA_PADRAO,lojaSalva());desenhaTudo()}});

if(MODO_DEMO){if(sessao.tem())mostraPainel();else{$("entrar").hidden=false;$("eSenhaC").hidden=true;$("eEmail").disabled=true;$("eEmail").placeholder="disponível com o banco de dados";$("eNota").innerHTML="O painel está em <b>modo demonstração</b>: o que você salvar fica só neste aparelho.";$("eBotao").textContent="Entrar na demonstração"}}
else if(!sb){mostraEntrar("Não deu para carregar o painel. Confira a internet e recarregue a página.");$("eBotao").disabled=true}
else abreComSessao();
