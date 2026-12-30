/* Dias de Marmita · dados da loja: cardápio, preços, entrega e funcionamento.
   Este é o PADRÃO. O dono muda tudo isso no painel (/admin); o que ele salva passa por cima daqui (veja loja.js).
   Para mudar o padrão à mão, edite aqui ou use "Exportar" no painel e cole o resultado neste arquivo. */
const LOJA_PADRAO = {
  versao: 2,
  empresa: {nome:"Dias de Marmita", cnpj:"55.712.462/0001-23", contato:"WhatsApp (44) 99100-3435"},   // CNPJ e contato: aparece no aviso de privacidade quando CNPJ ou contato estiverem preenchidos
  whatsapp: "5544991003435",                                               // só dígitos, com 55 e DDD

  /* funcionamento: aberta ou fechada
     modo "manual": o dono abre e fecha no painel (campo aberto)
     modo "horario": abre sozinha nos dias e horas abaixo; "excecao" fecha (ou abre) um dia específico
     quandoFechada: "agendar" deixa pedir para os próximos dias de entrega (pronta entrega fica parada)
                    "bloquear" não deixa enviar pedido nenhum */
  status: {modo:"manual", aberto:true, dias:[1,2,3,4,5,6], abre:"08:00", fecha:"20:00", excecao:null, quandoFechada:"agendar", mensagem:""},

  /* entrega
     dias: dias da semana com entrega (0 domingo ... 6 sábado)
     corte: hora até a qual se pede para o dia seguinte ("" = sem horário de corte)
     semEntrega: datas sem entrega, como feriados ("2026-12-25")
     janela: quantos dias para frente o calendário mostra · maxDias: máximo de dias num pedido dividido */
  /* taxa: taxa de cada entrega em Maringá e região (toda cidade fora da lista taxas) · taxas: [cidade, taxa]
     retirada: o cliente pode retirar no local, sem taxa · endRetirada: endereço mostrado ("" = combinado no WhatsApp) */
  entrega: {horarios:["12h às 14h","18h30 às 20h"], dias:[0,1,2,3,4,5,6], corte:"", semEntrega:[], janela:60, maxDias:4, taxa:10, taxas:[["Sarandi",15]], retirada:true, endRetirada:"Av. Deputado José Alves dos Santos, 4526 - Maringá"},

  pagamento: {formas:["Pix","Crédito","Débito","VR","Alelo","Coop Certo","Ticket"], pix:0.03, descQtd:[[20,0.06],[15,0.04],[10,0.02]]},   // descQtd: [a partir de N marmitas, desconto]
  aPartir: 19.5,   // "Cardápio a partir de" na tela inicial, em R$ (0 = calcula pelo menor preço do cardápio)
  limites: {qmax:99, maxPedido:150, pedidoMinimo:0},   // iguais por item · marmitas por pedido (acima: WhatsApp) · mínimo em R$ (0 = sem mínimo)
  porcao: {gramas:{P:100,M:150,G:200}, legumes:80},     // gramas de carbo e também de proteína em cada tamanho; legumes iguais em todo tamanho
  provisorio: {pratos:false, pronta:false, tamanhoG:false},   // preços ainda não confirmados: mostram "a confirmar"

  /* produtos · n: nome · img: foto (caminho em img/ ou foto enviada pelo painel) · oculto: some do site
     combos: itens = as 5 marmitas, escritas "Carbo com proteína"; kcal por tamanho; o tamanho sem faixa mostra "a confirmar"
     top: selo Mais pedido · restr: "Sem lactose", "Sem glúten", "Vegetariano", "Low carb" · prot: proteína (ex.: "28 a 35 g") */
  combos: [
    {n:"Leve",img:"cliente/combo-bem-estar",d:"Pratos menos calóricos.",kcal:{M:"250 a 320 kcal"},preco:{P:115,M:130,G:150},itens:["Purê de cabotiá com frango grelhado","Purê de cabotiá com ragu","Purê de batata com tilápia","Arroz integral com frango desfiado","Purê de mandioquinha com patinho moído"]},
    {n:"Energia",img:"cliente/combo-energize",d:"Refeição para seus dias mais puxados.",kcal:{M:"355 a 430 kcal"},preco:{P:120,M:135,G:155},itens:["Arroz com feijão e ragu","Arroz com feijão e frango desfiado","Macarrão com patinho moído","Purê de mandioca com strogonoff de carne","Batata assada com suíno barbecue"]},
    {n:"Os Preferidos do Chef",img:"cliente/combo-queridinhos",d:"As combinações mais queridas da casa.",kcal:{},preco:{P:110,M:125,G:145},itens:["Arroz com patinho moído","Purê de batata com frango grelhado","Arroz com strogonoff de frango","Purê de mandioquinha com ragu","Arroz com frango ao creme de milho"]},
    {n:"Caseiro",img:"cliente/combo-low-carb",d:"Os que agradam a todos!",kcal:{M:"280 a 370 kcal"},preco:{P:110,M:125,G:145},itens:["Macarrão com frango desfiado","Purê de batata com frango grelhado","Batata assada com ragu","Arroz com almôndegas ao molho","Arroz com strogonoff de frango"]}],
  pratos: [   // preco: só os tamanhos que existem; com um só, o site mostra "Tamanho único"
    {n:"Fricassê de frango",img:"cliente/prato-fricasse",d:"Frango desfiado envolvido em um creme de milho especial sem lactose, cremoso e bem temperado. Coberto com mussarela sem lactose. Conforto em forma de marmita.",preco:{M:25.5,G:28.5}},
    {n:"Escondidinho de carne moída",img:"cliente/prato-escondidinho",d:"Purê de mandioca cremoso, com temperos naturais. Por baixo, carne moída fresca, preparada na hora, ao nosso molho especial. Coberto com mussarela sem lactose.",preco:{M:31,G:36}},
    {n:"Escondidinho de strogonoff de carne",d:"Purê de mandioca com temperos naturais, recheado com strogonoff de carne sem lactose, feito com carne macia em cubos e molho cremoso. Finalizado com mussarela sem lactose.",preco:{M:31,G:36}},
    {n:"Sobrecoxa desossada ao molho vermelho com batata assada",d:"Sobrecoxa desossada, temperada com ervas e temperos naturais e assada no forno até dourar, ao molho vermelho especial. Acompanha batatas assadas sequinhas. Sem fritura e sem conservantes.",preco:{M:26.5,G:29}},
    {n:"Omelete de frango",d:"Dois ovos batidos na hora, recheados com frango desfiado temperado e mussarela sem lactose. Leve e cheio de proteína, perfeito para o almoço ou o jantar.",preco:{M:18}}],
  pronta: [   // naoMarmita: true = não soma na contagem de marmitas (doce, bebida, salgado)
    {n:"Arroz com strogonoff de frango",img:"cliente/pronta-strogonoff",d:"Tamanho M",preco:24.5},
    {n:"Macarrão com patinho moído",img:"cliente/pronta-macarrao",d:"Tamanho M",preco:30},
    {n:"Arroz com ragu",img:"cliente/ragu",d:"Carne desfiada, tamanho M",preco:30},
    {n:"Purê de mandioca com frango desfiado",img:"comida/frango-desfiado",d:"Tamanho M",preco:25.5},
    {n:"Brownie",img:"cliente/brownie",d:"120 g. Sem glúten. Contém lactose.",preco:15,naoMarmita:true},
    {n:"Açaizinho tradicional",img:"cliente/acaizinho-tradicional",d:"70 ml, com banana e guaraná. Pode conter soja.",preco:4,naoMarmita:true},
    {n:"Açaizinho zero açúcar",img:"cliente/acaizinho-zero",d:"70 ml, com banana e guaraná. Só 41 kcal. Pode conter soja.",preco:4.5,naoMarmita:true},
    {n:"Açaizinho protein",img:"cliente/acaizinho-protein",d:"70 ml, com 10 g de proteína e zero açúcar. Só 76 kcal. Pode conter soja.",naoMarmita:true,esgotado:true}],   // esgotado: aparece como Indisponível; pode ficar sem preço

  /* monte a sua · precos: por tipo de proteína [P, M, G] · carbos: [nome, foto, acréscimo] · prots: [nome, foto, tipo] · extras: [nome, preço]
     kcal: calorias de cada ingrediente, preenchidas pelo dono no painel. "c:Nome" carboidrato e "p:Nome" proteína em kcal a cada 100 g;
           "e:Nome" extra em kcal da porção; "legumes" em kcal da porção de legumes. Sem valor (ou 0) = a soma não aparece no site */
  monte: {
    precos: {frango:[22.5,24.5,27.5],vegetal:[22.5,24.5,27.5],carne:[25,30,35.5],suino:[23.5,25.5,28.5],tilapia:[26,32,38]},
    carbos: [["Arroz branco","arroz-branco",0],["Arroz integral","arroz-integral",0],["Penne sem glúten","penne",0],["Purê de mandioquinha","pure-mandioquinha",3],["Purê de batata","pure",0],["Purê de cabotiá","pure-cabotia",0],["Purê de mandioca","pure-mandioca",0],["Batata assada","",0]],
    prots: [["Frango desfiado","frango-desfiado","frango"],["Frango grelhado","frango-grelhado","frango"],["Frango ao creme de milho","frango-creme-milho","frango"],["Strogonoff de frango","strogonoff-frango","frango"],["Strogonoff de carne","strogonoff-carne","carne"],["Carne de panela (ragu)","ragu","carne"],["Patinho moído","carne-moida","carne"],["Almôndegas","almondegas","carne"],["Tiras de carne","cliente/tiras-de-carne","carne"],["Filé mignon suíno","file-suino","suino"],["Filé de tilápia","tilapia","tilapia"],["Grão-de-bico","grao-de-bico","vegetal"],["Strogonoff de grão-de-bico","strogonoff-grao","vegetal"],["Lentilha","lentilha","vegetal"]],
    extras: [["Fatia de mussarela",3.5],["Legumes a mais (50 g)",2],["Grão-de-bico (60 g)",2.5],["Feijão (100 g)",2],["Lentilha",2.5]],
    carboExtra: 2.5,   // preço do carbo extra (porção do P, um só por marmita, o cliente escolhe qual) · 0 = não oferece
    protExtra: {frango:2,suino:2.5,carne:4.5,tilapia:5.5,vegetal:2},   // 50 g de proteína a mais, pelo tipo · 0 = não oferece
    kcal: {
      "c:Arroz branco":128,"c:Arroz integral":124,"c:Penne sem glúten":150,"c:Purê de mandioquinha":90,"c:Purê de batata":85,"c:Batata assada":105,"c:Purê de cabotiá":55,"c:Purê de mandioca":130,
      "p:Frango grelhado":159,"p:Strogonoff de frango":157,"p:Frango desfiado":163,"p:Frango ao creme de milho":140,"p:Patinho moído":210,"p:Strogonoff de carne":173,"p:Carne de panela (ragu)":200,"p:Almôndegas":190,"p:Tiras de carne":215,"p:Filé mignon suíno":170,"p:Filé de tilápia":128,"p:Lentilha":93,"p:Grão-de-bico":164,"p:Strogonoff de grão-de-bico":157,
      "e:Grão-de-bico (60 g)":98,"e:Feijão (100 g)":76,"e:Lentilha":56,"e:Fatia de mussarela":66,"e:Legumes a mais (50 g)":30,
      "legumes":50},
    /* descrição que aparece ao segurar o dedo, passar o mouse ou tocar no "i" · chave: o nome sem acento e em minúsculas */
    desc: {
      "legumes":"Mix de legumes frescos, refogado em temperos naturais e ervas, sem adição de gorduras ou conservantes. Acompanha: abóbora cabotiá, batata-doce crispy, batata inglesa assada, cenoura e cabotiá assado.",
      "frango desfiado":"Filé de peito de frango desfiado, com temperos naturais, sem adição de gorduras ou conservantes.",
      "frango grelhado":"Filé de peito de frango grelhado, suculento, cortado em cubos, com temperos naturais, sem adição de gorduras ou conservantes.",
      "frango ao creme de milho":"Filé de peito de frango desfiado com creme de milho sem lactose, suculento, sem adição de gorduras ou conservantes.",
      "strogonoff de frango":"Filé de peito de frango em cubos, com creme de leite sem lactose, ketchup light e mostarda light, sem adição de gorduras ou conservantes.",
      "strogonoff de carne":"Coxão mole limpo, em cubos, com creme de leite sem lactose, ketchup light e mostarda light, sem adição de gorduras ou conservantes.",
      "carne de panela (ragu)":"Coxão mole e acém limpos, em cubos, cozidos na pressão com temperos naturais até desfiarem, sem adição de gorduras ou conservantes.",
      "patinho moido":"Patinho moído de primeira, com temperos naturais e molho especial, sem adição de gorduras ou conservantes.",
      "almondegas":"Feitas somente com patinho moído e temperos naturais, finalizadas no molho especial, sem adição de gorduras ou conservantes.",
      "tiras de carne":"Coxão mole limpo, cortado em tiras, grelhado com temperos naturais, sem adição de gorduras ou conservantes.",
      "file mignon suino":"Filé mignon suíno em cubos, grelhado com temperos naturais e finalizado no molho barbecue, sem adição de gorduras ou conservantes.",
      "file de tilapia":"Filé de tilápia grelhado com temperos naturais, sem adição de gorduras ou conservantes.",
      "grao-de-bico":"Grão-de-bico cozido e temperado na hora, sem adição de gorduras ou conservantes.",
      "strogonoff de grao-de-bico":"Grão-de-bico cozido e temperado, com ketchup light, mostarda light e creme de leite sem lactose, sem adição de gorduras ou conservantes.",
      "lentilha":"Lentilha feita na hora, temperada com ervas e temperos naturais, sem adição de gorduras ou conservantes."}}
};
