/* Pix do site: monta o código "copia e cola" (padrão BR Code do Banco Central), já com o valor, e desenha o QR Code.
   Tudo é feito no celular da pessoa: sem biblioteca, sem internet e sem banco no meio. O site NÃO sabe se o Pix foi pago: quem confere é a loja.
   A chave fica só aqui, de propósito: ela não muda pelo painel nem pelo banco de dados. */
const PIX_CONTA = {chave:"55712462000123", mostra:"55.712.462/0001-23", nome:"DIAS DE MARMITA", cidade:"MARINGA"};   // nome e cidade: sem acento, até 25 e 15 letras

function codigoPix(valor){
  const campo=(id,t)=>id+String(t.length).padStart(2,"0")+t;   // cada campo: número, tamanho e texto
  const s=campo("00","01")+campo("26",campo("00","br.gov.bcb.pix")+campo("01",PIX_CONTA.chave))+campo("52","0000")+campo("53","986")
    +campo("54",valor.toFixed(2))+campo("58","BR")+campo("59",PIX_CONTA.nome)+campo("60",PIX_CONTA.cidade)+campo("62",campo("05","***"))+"6304";
  return s+crcPix(s);
}
function crcPix(s){   // CRC16 (0x1021, começa em 0xFFFF): o banco recusa o código se um só caractere mudar
  let r=0xFFFF;
  for(let k=0;k<s.length;k++){r^=s.charCodeAt(k)<<8;for(let i=0;i<8;i++)r=(r&0x8000?r<<1^0x1021:r<<1)&0xFFFF}
  return r.toString(16).toUpperCase().padStart(4,"0");
}

/* QR Code (ISO 18004), correção de erro M, versões 1 a 10. Devolve a grade: true = quadradinho escuro */
function qrGrade(texto){
  const ECC=[0,10,16,26,18,24,16,18,22,22,26],BL=[0,1,1,1,2,2,4,4,4,5,5],by=[...texto].map(c=>c.charCodeAt(0));
  if(by.some(x=>x>126))throw Error("QR: só texto simples");
  const cabe=v=>{let r=(16*v+128)*v+64;if(v>1){const a=Math.floor(v/7)+2;r-=(25*a-10)*a-55;if(v>6)r-=36}return r>>3};   // bytes que cabem na versão
  let v=1;while(v<=10&&4+(v<10?8:16)+8*by.length>(cabe(v)-ECC[v]*BL[v])*8)v++;
  if(v>10)throw Error("QR: texto longo demais");
  /* dados */
  const nd=cabe(v)-ECC[v]*BL[v],bits=[],poe=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push(x>>i&1)};
  poe(4,4);poe(by.length,v<10?8:16);by.forEach(x=>poe(x,8));poe(0,Math.min(4,nd*8-bits.length));while(bits.length%8)bits.push(0);
  const d=[];for(let i=0;i<bits.length;i+=8)d.push(parseInt(bits.slice(i,i+8).join(""),2));
  for(let p=0xEC;d.length<nd;p^=0xEC^0x11)d.push(p);
  /* correção de erro (Reed-Solomon) por bloco, e os blocos intercalados */
  const vezes=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=z<<1^(z>>7)*0x11D;z^=(y>>i&1)*x}return z&255};
  const g=Array(ECC[v]).fill(0);g[ECC[v]-1]=1;for(let i=0,raiz=1;i<ECC[v];i++,raiz=vezes(raiz,2))for(let j=0;j<g.length;j++){g[j]=vezes(g[j],raiz);if(j+1<g.length)g[j]^=g[j+1]}
  const resto=b=>{const r=Array(g.length).fill(0);for(const x of b){const f=x^r.shift();r.push(0);g.forEach((c,i)=>r[i]^=vezes(c,f))}return r};
  const curtos=BL[v]-cabe(v)%BL[v],tam=Math.floor(cabe(v)/BL[v])-ECC[v],blocos=[];
  for(let i=0,k=0;i<BL[v];i++){const n=tam+(i>=curtos),b=d.slice(k,k+n);k+=n;blocos.push([b,resto(b)])}
  const fim=[];for(let i=0;i<=tam;i++)blocos.forEach(([b])=>i<b.length&&fim.push(b[i]));for(let i=0;i<ECC[v];i++)blocos.forEach(([,r])=>fim.push(r[i]));
  /* desenhos fixos */
  const n=17+4*v,G=Array.from({length:n},()=>Array(n).fill(false)),F=G.map(l=>l.map(()=>false)),fixo=(x,y,c)=>{if(x>=0&&y>=0&&x<n&&y<n){G[y][x]=!!c;F[y][x]=true}};
  for(let i=0;i<n;i++){fixo(6,i,i%2===0);fixo(i,6,i%2===0)}
  for(const [cx,cy] of [[3,3],[n-4,3],[3,n-4]])for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const m=Math.max(Math.abs(x),Math.abs(y));fixo(cx+x,cy+y,m!==2&&m!==4)}
  if(v>1){const q=Math.floor(v/7)+2,passo=Math.ceil((n-13)/(q*2-2))*2,pos=[6];for(let p=n-7;pos.length<q;p-=passo)pos.splice(1,0,p);
    pos.forEach((cy,i)=>pos.forEach((cx,j)=>{if((!i&&!j)||(!i&&j===q-1)||(i===q-1&&!j))return;for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)fixo(cx+x,cy+y,Math.max(Math.abs(x),Math.abs(y))!==1)}))}
  if(v>6){let r=v;for(let i=0;i<12;i++)r=r<<1^(r>>11)*0x1F25;const b=v<<12|r;for(let i=0;i<18;i++){const a=n-11+i%3,c=Math.floor(i/3);fixo(a,c,b>>i&1);fixo(c,a,b>>i&1)}}
  const formato=m=>{let r=m;for(let i=0;i<10;i++)r=r<<1^(r>>9)*0x537;const b=(m<<10|r)^0x5412,t=i=>b>>i&1;   // nível M = 00
    for(let i=0;i<6;i++)fixo(8,i,t(i));fixo(8,7,t(6));fixo(8,8,t(7));fixo(7,8,t(8));for(let i=9;i<15;i++)fixo(14-i,8,t(i));
    for(let i=0;i<8;i++)fixo(n-1-i,8,t(i));for(let i=8;i<15;i++)fixo(8,n-15+i,t(i));fixo(8,n-8,1)};
  formato(0);
  /* dados em zigue-zague, de baixo para cima */
  for(let dir=n-1,k=0;dir>=1;dir-=2){if(dir===6)dir=5;for(let i=0;i<n;i++)for(let j=0;j<2;j++){const x=dir-j,y=(dir+1)&2?i:n-1-i;if(!F[y][x]&&k<fim.length*8){G[y][x]=!!(fim[k>>3]>>(7-(k&7))&1);k++}}}
  /* das 8 máscaras, fica a mais fácil de ler */
  const M=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2];
  const usa=m=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!F[y][x]&&!M[m](x,y))G[y][x]=!G[y][x]};
  const nota=()=>{let s=0,escuros=0;const col=G[0].map((_,x)=>G.map(l=>l[x]));
    for(const l of [...G,...col]){const t=l.map(c=>c?1:0).join("");for(const r of t.match(/0+|1+/g))if(r.length>4)s+=r.length-2;const b="0000"+t+"0000";for(let i=0;i+11<=b.length;i++){const w=b.substr(i,11);if(w==="10111010000"||w==="00001011101")s+=40}}
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){escuros+=G[y][x];if(x&&y&&G[y][x]===G[y-1][x]&&G[y][x]===G[y][x-1]&&G[y][x]===G[y-1][x-1])s+=3}
    return s+Math.floor(Math.abs(escuros*20/(n*n)-10))*10};
  let melhor=0,menor=Infinity;for(let m=0;m<8;m++){usa(m);formato(m);const p=nota();if(p<menor){menor=p;melhor=m}usa(m)}
  usa(melhor);formato(melhor);
  return G;
}
function qrSvg(texto){   // 4 quadradinhos de margem branca em volta: sem ela, muitos leitores não acham o código
  const G=qrGrade(texto),n=G.length+8;let p="";
  G.forEach((l,y)=>{for(let x=0;x<l.length;x++)if(l[x]){let w=1;while(l[x+w])w++;p+=`M${x+4} ${y+4}h${w}v1h-${w}z`;x+=w}});
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#000" d="${p}"/></svg>`;
}
