/* Dias de Marmita · onde ficam os dados da loja, usado pelo site e pelo painel do dono.
   Hoje (modo demonstração) o que o painel salva fica só no navegador de quem salvou, em localStorage.
   Quando o Supabase entrar, só este arquivo muda: o site passa a ler do banco e o painel a gravar nele. */
const LOJA_CHAVE = "ddm.loja";
const MODO_DEMO = true;   // false quando os dados vierem do banco

/* o que foi salvo passa por cima do padrão; partes novas do padrão continuam valendo */
function juntaLoja(padrao, salvo){
  if(!salvo||typeof salvo!=="object")return structuredClone(padrao);
  const r=structuredClone(padrao);
  for(const k of Object.keys(salvo)){
    const p=padrao[k],s=salvo[k];
    r[k]=p&&typeof p==="object"&&!Array.isArray(p)&&s&&typeof s==="object"&&!Array.isArray(s)?{...p,...s}:s;
  }
  return r;
}
function lojaSalva(){try{return JSON.parse(localStorage.getItem(LOJA_CHAVE))}catch(e){return null}}
function salvaLoja(dados){   // devolve false se não coube (fotos grandes demais, por exemplo)
  try{localStorage.setItem(LOJA_CHAVE,JSON.stringify({...dados,salvoEm:Date.now()}));return true}catch(e){return false}
}
function apagaLojaSalva(){try{localStorage.removeItem(LOJA_CHAVE)}catch(e){}}
const LOJA = juntaLoja(LOJA_PADRAO, lojaSalva());

/* datas e horas */
const isoDia = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const minutos = hhmm => {const m=/^(\d{1,2}):(\d{2})$/.exec(hhmm||"");return m?+m[1]*60+ +m[2]:null};
const DIAS_SEMANA = ["domingo","segunda","terça","quarta","quinta","sexta","sábado"];

/* aberta ou fechada agora. Atenção: usa o relógio do aparelho; com o banco, a hora passa a vir do servidor. */
function estadoLoja(L=LOJA, agora=new Date()){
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
function textoEstado(est, L=LOJA, agora=new Date()){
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
function primeiraEntrega(L=LOJA, agora=new Date()){   // amanhã, ou depois de amanhã se já passou do horário de corte; e só em dia de entrega
  const e=L.entrega||{}, c=minutos(e.corte), d=new Date(agora);d.setHours(0,0,0,0);
  d.setDate(d.getDate()+(c!=null&&agora.getHours()*60+agora.getMinutes()>=c?2:1));
  for(let i=0;i<(e.janela||60)&&!podeEntregar(d,L);i++)d.setDate(d.getDate()+1);
  return d;
}
