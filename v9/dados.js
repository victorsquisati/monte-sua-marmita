/* Dias de Marmita · dados da loja: cardápio, preços, entrega e funcionamento.
   Este é o PADRÃO. O dono muda tudo isso no painel (/admin); o que ele salva passa por cima daqui (veja loja.js).
   Para mudar o padrão à mão, edite aqui ou use "Exportar" no painel e cole o resultado neste arquivo. */
const LOJA_PADRAO = {
  versao: 1,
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
  provisorio: {pratos:true, pronta:true, tamanhoG:true},   // preços ainda não confirmados: mostram "a confirmar"

  /* produtos · n: nome · img: foto (caminho em img/ ou foto enviada pelo painel) · oculto: some do site
     combos: itens = as 5 marmitas, escritas "Carbo com proteína"; kcal por tamanho; o tamanho sem faixa mostra "a confirmar"
     top: selo Mais pedido · restr: "Sem lactose", "Sem glúten", "Vegetariano", "Low carb" · prot: proteína (ex.: "28 a 35 g") */
  combos: [
    {n:"Low Carb Lovers",img:"cliente/combo-low-carb",kcal:{M:"250 a 350 kcal"},preco:{P:95,M:105,G:115},itens:["Purê de cabotiá com carne moída","Purê de cabotiá com ragu","Purê de batata com frango grelhado","Purê de batata-doce com frango desfiado","Arroz com strogonoff de frango"]},
    {n:"Energize-se",img:"cliente/combo-energize",kcal:{M:"350 a 450 kcal"},preco:{P:100,M:110,G:120},itens:["Macarrão com patinho moído","Arroz com feijão e ragu","Arroz com strogonoff de frango","Purê de batata-doce com frango grelhado","Mandioca com patinho ao molho"]},
    {n:"Queridinhos do Chef",img:"cliente/combo-queridinhos",kcal:{M:"350 a 450 kcal"},preco:{P:105,M:115,G:125},itens:["Arroz com strogonoff de carne","Purê de mandioquinha com ragu","Mandioca com porquinho no barbecue","Purê de batata com frango grelhado","Macarrão com frango desfiado"]},
    {n:"Bem-Estar",img:"cliente/combo-bem-estar",kcal:{M:"280 a 350 kcal"},preco:{P:100,M:110,G:120},itens:["Arroz integral com frango desfiado","Purê de batata-doce com patinho","Purê de batata com ragu","Purê de cabotiá com frango desfiado","Arroz integral com hambúrguer de patinho"]}],
  pratos: [
    {n:"Omelete",d:"Ovos, legumes e ervas.",preco:{P:18,M:20,G:22}},
    {n:"Fricassê de frango",img:"cliente/prato-fricasse",d:"Frango cremoso com milho, gratinado.",preco:{P:20,M:22,G:24}},
    {n:"Escondidinho de carne moída",img:"cliente/prato-escondidinho",d:"Purê de mandioca com patinho moído.",preco:{P:21,M:23,G:25}},
    {n:"Escondidinho de strogonoff",d:"Purê com strogonoff de carne.",preco:{P:21,M:23,G:25}},
    {n:"Sobrecoxa desossada ao molho vermelho com batata assada",d:"Sobrecoxa sem osso, molho vermelho e batata assada.",preco:{P:20,M:22,G:24}}],
  pronta: [   // naoMarmita: true = não soma na contagem de marmitas (doce, bebida, salgado)
    {n:"Arroz com strogonoff de frango",img:"cliente/pronta-strogonoff",d:"Tamanho M",preco:24},
    {n:"Purê de batata com frango grelhado",img:"cliente/pronta-pure-frango",d:"Tamanho M",preco:24},
    {n:"Macarrão com patinho moído",img:"cliente/pronta-macarrao",d:"Tamanho M",preco:26},
    {n:"Brownie",img:"cliente/pronta-brownie",d:"Para depois do almoço.",preco:9,naoMarmita:true}],

  /* monte a sua · precos: por tipo de proteína [P, M, G] · carbos: [nome, foto, acréscimo] · prots: [nome, foto, tipo] · extras: [nome, preço]
     kcal: calorias da marmita montada, quando vierem: kcal["M|Arroz integral|Frango grelhado"]=420 */
  monte: {
    precos: {frango:[19,21.5,23],vegetal:[19,21.5,23],carne:[22,24,26],suino:[20,22.5,23.5],tilapia:[23.5,25.5,30]},
    carbos: [["Arroz branco","arroz-branco",0],["Arroz integral","arroz-integral",0],["Penne sem glúten","penne",0],["Purê de mandioquinha","pure-mandioquinha",3],["Purê de batata-doce","pure-batata-doce",0],["Purê de batata","pure",0],["Purê de cabotiá","pure-cabotia",0],["Purê de mandioca","pure-mandioca",0],["Mandioca com ervas","mandioca",0]],
    prots: [["Frango desfiado","frango-desfiado","frango"],["Frango grelhado","frango-grelhado","frango"],["Frango ao creme de milho","frango-creme-milho","frango"],["Strogonoff de frango","strogonoff-frango","frango"],["Strogonoff de carne","strogonoff-carne","carne"],["Carne de panela (ragu)","ragu","carne"],["Patinho moído","carne-moida","carne"],["Hambúrguer de patinho","hamburguer","carne"],["Almôndegas","almondegas","carne"],["Filé suíno","file-suino","suino"],["Filé de tilápia","tilapia","tilapia"],["Grão-de-bico","grao-de-bico","vegetal"],["Strogonoff de grão-de-bico","strogonoff-grao","vegetal"],["Lentilha","lentilha","vegetal"],["Carne de soja","soja","vegetal"]],
    extras: [["Molho mostarda e mel",3],["Molho maionese verde",3],["Grão-de-bico (60 g)",2.5],["Feijão (100 g)",2],["Lentilha",2.5]],
    carboExtra: 2.5,   // preço do carbo extra (porção do P, um só por marmita, o cliente escolhe qual) · 0 = não oferece
    kcal: {}}
};
