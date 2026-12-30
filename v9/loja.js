/* Dias de Marmita · onde ficam os dados da loja, usado pelo site e pelo painel do dono.
   Os dados ficam no Supabase (projeto site-do-dias, tabela loja; ver supabase/esquema.sql).
   O site lê com a chave pública, que só deixa ler. Só o dono logado no painel consegue salvar.
   Sem endereço do Supabase abaixo, tudo volta ao modo demonstração: o painel salva só no navegador. */
const SUPABASE = {
  url:   "https://mzkarfpmfzcudemqkhdm.supabase.co",
  chave: "sb_publishable_jq1sKXeTMSJ2uscx2JkyFw_mHj3y2HN",   // chave pública: pode ficar no site
};
const MODO_DEMO = !SUPABASE.url;
const LOJA_CHAVE = MODO_DEMO ? "ddm.loja" : "ddm.lojaCache";   // demonstração: o que o painel salvou; banco: última cópia lida, para abrir rápido e sem internet
/* o que foi salvo passa por cima do padrão; partes novas do padrão continuam valendo.
   Cada parte salva é conferida: se vier com formato errado (cópia estragada, dado antigo), vale a do padrão,
   para o site nunca deixar de abrir por causa de um dado ruim. */
const tipoDe = v => Array.isArray(v)?"array":v===null?"null":typeof v;
function confere(p, s){
  const tp=tipoDe(p);
  if(tp==="null")return s===undefined?null:s;                       // ex.: excecao (null ou {data, aberto})
  if(tp==="object"){
    if(tipoDe(s)!=="object")return structuredClone(p);
    const r={};for(const k of Object.keys(p))r[k]=k in s?confere(p[k],s[k]):structuredClone(p[k]);return r;
  }
  if(tp==="array"){
    if(tipoDe(s)!=="array")return structuredClone(p);
    const m=p[0];
    if(m===undefined)return s.filter(x=>typeof x==="string"||typeof x==="number");   // lista vazia no padrão, ex.: semEntrega
    return s.filter(x=>tipoDe(x)===tipoDe(m)&&(tipoDe(m)!=="array"||(x.length===m.length&&x.every((y,i)=>typeof y===typeof m[i]))));
  }
  return tipoDe(s)===tp&&(tp!=="number"||isFinite(s))?s:p;
}
const textos = o => tipoDe(o)==="object"?Object.fromEntries(Object.entries(o).filter(([,v])=>typeof v==="string")):{};
const semTags = s => s.replace(/[<>|]/g,"").replace(/"/g,"”");   // aspas e | também saem: o nome entra em atributo e na chave do item
const chaveNome = s => String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();   // "Almôndegas" vira "almondegas": acha a descrição pelo nome
const precoOk = (v, cat) => cat==="pronta" ? typeof v==="number"&&v>0 : tipoDe(v)==="object"&&["P","M","G"][cat==="pratos"?"some":"every"](t=>typeof v[t]==="number"&&v[t]>0);   // prato pode não ter todos os tamanhos
function confereProdutos(lista, cat){   // tira o produto sem nome ou sem preço válido; o resto dele é limpo campo a campo
  if(tipoDe(lista)!=="array")return null;
  return lista.filter(p=>tipoDe(p)==="object"&&typeof p.n==="string"&&p.n.trim()&&(precoOk(p.preco,cat)||(cat==="pronta"&&p.esgotado===true))&&(cat!=="combos"||(tipoDe(p.itens)==="array"&&p.itens.length&&p.itens.every(i=>typeof i==="string"))))
    .map(p=>{const r={n:semTags(p.n)};if(precoOk(p.preco,cat))r.preco=p.preco;if(cat==="pronta"&&p.esgotado===true)r.esgotado=true;   // os textos vão para a página: tira < e >
      for(const k of ["img","d","prot"])if(typeof p[k]==="string")r[k]=k==="img"?p[k]:semTags(p[k]);
      for(const k of ["top","oculto","naoMarmita"])if(p[k]===true)r[k]=true;
      if(p.doce===true)r.naoMarmita=true;   // nome antigo do mesmo campo
      if(tipoDe(p.restr)==="array")r.restr=p.restr.filter(x=>typeof x==="string").map(semTags);
      if(p.itens)r.itens=p.itens.map(semTags);if(p.kcal)r.kcal=Object.fromEntries(Object.entries(textos(p.kcal)).map(([k,v])=>[k,semTags(v)]));
      return r});
}
/* Monte a sua: carboidrato [nome, foto, acréscimo], proteína [nome, foto, tipo], extra [nome, preço].
   Um true no fim do item = oculto no site. Nome sem | , ; > porque o site usa esses sinais para montar o pedido. */
const nomeMonte = s => typeof s==="string" ? s.replace(/[<>|,;]/g,"").replace(/"/g,"”").trim().replace(/\s+/g," ").slice(0,50) : "";
const fotoMonte = a => typeof a==="string"&&/^(data:image\/[\w+.-]+;base64,[\w+/=]+|https:\/\/[^\s"'<>()]+|[\w\/-]+)$/.test(a) ? a : "";
const REAIS = new Set(["almondegas","carne-moida","frango-creme-milho","frango-grelhado","grao-de-bico","ragu","strogonoff-frango"]);   // fotos do cliente em img/cliente; as outras em img/comida
function confereMonte(p, s){
  const r=structuredClone(p);if(tipoDe(s)!=="object")return r;
  if(tipoDe(s.precos)==="object")for(const t of Object.keys(p.precos)){const v=s.precos[t];if(Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==="number"&&x>0&&x<1000))r.precos[t]=[...v]}
  const lista=(l,item,podeVazia)=>{
    if(!Array.isArray(l))return null;const vistos=new Set();
    const o=l.map(x=>Array.isArray(x)?item(x):null).filter(x=>x&&x[0]&&!vistos.has(x[0].toLowerCase())&&vistos.add(x[0].toLowerCase()));
    return o.length||podeVazia?o:null};
  const fim=x=>x===true?[true]:[], preco=v=>typeof v==="number"&&v>=0&&v<1000;
  r.carbos=lista(s.carbos,c=>preco(c[2])?[nomeMonte(c[0]),fotoMonte(c[1]),c[2],...fim(c[3])]:null)||r.carbos;
  r.prots=lista(s.prots,c=>typeof c[2]==="string"&&Object.hasOwn(p.precos,c[2])?[nomeMonte(c[0]),fotoMonte(c[1]),c[2],...fim(c[3])]:null)||r.prots;
  r.extras=lista(s.extras,c=>preco(c[1])&&!/^carbo extra/i.test(c[0])?[nomeMonte(c[0]),c[1],...fim(c[2])]:null,true)||r.extras;
  if(preco(s.carboExtra))r.carboExtra=s.carboExtra;   // o carbo extra virou campo próprio: o extra antigo com esse nome sai da lista
  if(tipoDe(s.protExtra)==="object")for(const t of Object.keys(p.protExtra))if(preco(s.protExtra[t]))r.protExtra[t]=s.protExtra[t];
  for(const [k,v] of Object.entries(textos(s.desc)))r.desc[chaveNome(k)]=semTags(v).slice(0,300);   // vazia = o dono tirou a descrição
  if(tipoDe(s.kcal)==="object")r.kcal=Object.fromEntries(Object.entries(s.kcal).filter(([k,v])=>/^([cpe]:.{1,60}|legumes)$/.test(k)&&typeof v==="number"&&v>0&&v<=5000));   // calorias por ingrediente
  return r;
}
function juntaLoja(padrao, salvo){
  const r=structuredClone(padrao);
  if(tipoDe(salvo)!=="object")return r;
  for(const k of Object.keys(padrao)){
    if(!(k in salvo))continue;
    const s=salvo[k];
    if(k==="combos"||k==="pratos"||k==="pronta"){const l=confereProdutos(s,k);if(l)r[k]=l}
    else if(k==="monte")r.monte=confereMonte(padrao.monte,s);
    else r[k]=confere(padrao[k],s);
  }
  const ex=r.status.excecao;if(ex!==null&&!(tipoDe(ex)==="object"&&typeof ex.data==="string"&&typeof ex.aberto==="boolean"))r.status.excecao=null;
  if(!["manual","horario"].includes(r.status.modo))r.status.modo="manual";
  if(!["agendar","bloquear"].includes(r.status.quandoFechada))r.status.quandoFechada="agendar";
  if(!r.entrega.horarios.length)r.entrega.horarios=[...padrao.entrega.horarios];
  if(!r.pagamento.formas.length)r.pagamento.formas=[...padrao.pagamento.formas];
  if(!r.entrega.dias.length)r.entrega.dias=[...padrao.entrega.dias];   // sem dia nenhum, o site ficaria sem data de entrega
  if(!r.status.dias.length)r.status.dias=[...padrao.status.dias];
  const en=r.entrega,vale=v=>typeof v==="number"&&v>=0&&v<=500,cid=s=>s.replace(/[<>"|]/g,"").trim().replace(/\s+/g," ").slice(0,40);
  if(!vale(en.taxa))en.taxa=padrao.entrega.taxa;
  {const vistas=new Set();en.taxas=en.taxas.map(([c,v])=>[cid(c),v]).filter(([c,v])=>c&&vale(v)&&!vistas.has(c.toLowerCase())&&vistas.add(c.toLowerCase()))}
  en.endRetirada=semTags(en.endRetirada).trim().slice(0,200);
  return r;
}
function lojaSalva(){try{return JSON.parse(localStorage.getItem(LOJA_CHAVE))}catch(e){return null}}
function salvaLoja(dados){   // no aparelho. Devolve false se não coube (fotos grandes demais, por exemplo)
  try{localStorage.setItem(LOJA_CHAVE,JSON.stringify({...dados,salvoEm:Date.now()}));return true}catch(e){return false}
}
function apagaLojaSalva(){try{localStorage.removeItem(LOJA_CHAVE)}catch(e){}}
let LOJA = juntaLoja(LOJA_PADRAO, lojaSalva());

/* ---------- banco ---------- */
let DIF_RELOGIO = 0;   // quanto o relógio do aparelho está errado, em ms, comparado com o do servidor
async function lojaDoBanco(espera=5000){   // {dados, agora} ou null se o banco não respondeu
  if(MODO_DEMO)return null;
  const c=new AbortController(),t=setTimeout(()=>c.abort(),espera),ida=Date.now();
  try{
    const r=await fetch(SUPABASE.url+"/rest/v1/rpc/loja_publica",{method:"POST",signal:c.signal,cache:"no-store",
      headers:{apikey:SUPABASE.chave,"Content-Type":"application/json"},body:"{}"});
    if(!r.ok)return null;
    const j=await r.json(),volta=Date.now(),srv=Date.parse(j.agora);
    if(isFinite(srv))DIF_RELOGIO=srv-(ida+volta)/2;
    return tipoDe(j.dados)==="object"?j:null;
  }catch(e){return null}finally{clearTimeout(t)}
}
/* o site chama antes de começar: troca o padrão (ou a última cópia) pelo que está no banco */
async function carregaLoja(){
  const j=await lojaDoBanco(3500);if(!j)return false;   // banco fora do ar ou lento: abre com a última cópia (ou o padrão)
  LOJA=juntaLoja(LOJA_PADRAO,j.dados);salvaLoja(j.dados);return true;
}
/* com o site aberto: o dono pode ter aberto ou fechado a loja. Só o estado muda na hora;
   cardápio e preços novos valem quando a página abrir de novo: LOJA_MUDOU faz a sacola recarregar antes de enviar (app.js) */
async function atualizaEstado(){
  if(MODO_DEMO){const d=lojaSalva();if(!d)return false;LOJA.status=juntaLoja(LOJA_PADRAO,d).status;return true}   // demonstração: o painel grava neste aparelho
  const j=await lojaDoBanco(4000);if(!j)return false;
  const novo=juntaLoja(LOJA_PADRAO,j.dados),sem=o=>JSON.stringify({...o,status:0});window.LOJA_MUDOU=sem(novo)!==sem(LOJA);LOJA.status=novo.status;salvaLoja(j.dados);return true;
}
/* hora de Maringá pelo relógio do servidor, mesmo que o celular esteja com a hora ou o fuso errados.
   As contas de dia e hora usam getHours/getDate, então a data devolvida já vem "no fuso" de Brasília (UTC−3) */
function agoraLoja(){
  const t=Date.now()+DIF_RELOGIO;
  return new Date(t+(new Date(t).getTimezoneOffset()-180)*60000);
}

/* páginas que dependem dos dados carregam depois deles: <script src="loja.js" data-depois="app.js"> */
(()=>{const s=document.currentScript,depois=s&&s.dataset.depois;if(!depois)return;
  const vai=()=>{const x=document.createElement("script");x.src=depois;x.onerror=()=>setTimeout(vai,2000);document.body.append(x)};
  if(s.dataset.espera==="nao")vai();else carregaLoja().finally(vai);
})();

/* datas e horas */
const isoDia = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const minutos = hhmm => {const m=/^(\d{1,2}):(\d{2})$/.exec(hhmm||"");return m?+m[1]*60+ +m[2]:null};
const DIAS_SEMANA = ["domingo","segunda","terça","quarta","quinta","sexta","sábado"];

/* aberta ou fechada agora, pela hora do servidor (agoraLoja) */
function estadoLoja(L=LOJA, agora=agoraLoja()){
  const s=L.status||{}, hoje=isoDia(agora);
  if(s.modo!=="horario")return {aberto:s.aberto!==false, proxima:null};
  const abre=minutos(s.abre), fecha=minutos(s.fecha), agoraMin=agora.getHours()*60+agora.getMinutes();
  const e=s.excecao&&s.excecao.data===hoje?s.excecao:null;   // exceção vale o dia inteiro: fechada hoje, ou aberta hoje fora do horário
  if(e&&e.aberto)return {aberto:true, proxima:null, fechaAs:null, hoje, excecao:true};
  const abreNoDia=d=>{const x=s.excecao;if(x&&x.data===isoDia(d)&&!x.aberto)return false;return (s.dias||[]).includes(d.getDay())};
  const aberto=abreNoDia(agora)&&abre!=null&&fecha!=null&&agoraMin>=abre&&agoraMin<fecha;
  let proxima=null;   // quando abre de novo
  if(!aberto&&abre!=null)for(let i=0;i<14;i++){const d=new Date(agora);d.setDate(d.getDate()+i);d.setHours(Math.floor(abre/60),abre%60,0,0);if(d>agora&&abreNoDia(d)){proxima=d;break}}
  return {aberto, proxima, fechaAs:aberto?s.fecha:null, hoje, excecao:!!e};
}
function textoEstado(est, L=LOJA, agora=agoraLoja()){
  const s=L.status||{};
  if(est.aberto)return {titulo:"Aberto agora", detalhe:est.fechaAs?`Recebendo pedidos até ${est.fechaAs.replace(/^0/,"").replace(":00","h").replace(":","h")}`:"Recebendo pedidos"};
  let quando="";
  if(est.proxima){const p=est.proxima,amanha=new Date(agora);amanha.setDate(agora.getDate()+1);
    const dia=isoDia(p)===isoDia(agora)?"hoje":isoDia(p)===isoDia(amanha)?"amanhã":DIAS_SEMANA[p.getDay()];
    quando=`Abre ${dia} às ${p.getHours()}h${p.getMinutes()?String(p.getMinutes()).padStart(2,"0"):""}`}
  return {titulo:"Fechado agora", detalhe:s.mensagem||quando||(s.quandoFechada==="bloquear"?"Não estamos recebendo pedidos no momento":"Você pode pedir para os próximos dias de entrega")};
}

/* entrega: o primeiro dia possível e se um dia pode ter entrega */
function podeEntregar(d, L=LOJA){
  const e=L.entrega||{};
  return (e.dias||[0,1,2,3,4,5,6]).includes(d.getDay())&&!(e.semEntrega||[]).includes(isoDia(d));
}
function primeiraEntrega(L=LOJA, agora=agoraLoja()){   // amanhã, ou depois de amanhã se já passou do horário de corte; e só em dia de entrega
  const e=L.entrega||{}, c=minutos(e.corte), d=new Date(agora);d.setHours(0,0,0,0);
  d.setDate(d.getDate()+(c!=null&&agora.getHours()*60+agora.getMinutes()>=c?2:1));
  for(let i=0;i<(e.janela||60)&&!podeEntregar(d,L);i++)d.setDate(d.getDate()+1);
  return d;
}
