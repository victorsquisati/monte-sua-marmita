# Dias de Marmita · Site de pedidos

Escopo para quem vai ajudar a construir. Situação em 18/12/2026.

- **Ver no ar (atual):** https://victorsquisati.github.io/monte-sua-marmita/v9/
- **Ver com dados de exemplo:** https://victorsquisati.github.io/monte-sua-marmita/v9/?exemplo (filtros, proteína e "Mais pedido" com dados inventados)
- **Código:** em `v9/`, sem framework e sem build: `index.html` (as telas), `estilo.css` (a aparência), `dados.js` (cardápio, preços e regras padrão), `loja.js` (lê do banco o que o painel salvou e calcula aberto/fechado e dias de entrega pela hora do servidor) e `app.js` (a lógica)
- **Painel do dono:** em `admin/` (`index.html`, `admin.css`, `admin.js`). Entra com e-mail e senha, e o botão "Senha" troca a senha de quem está logado. Só quem tem o e-mail na tabela `donos` consegue salvar.
- **Banco:** Supabase, projeto `site-do-dias`. O esquema está em `supabase/esquema.sql` (tabela `loja` com um registro só, em JSON; tabela `donos`; função `loja_publica`, que devolve os dados e a hora do servidor; pasta `fotos`). O site usa só a chave pública, que deixa ler e não gravar. A conta de cada dono é criada no Supabase em Authentication > Users, e o e-mail entra na tabela `donos`.
- **Travas de segurança (29/12):** `v9/index.html` e `admin/index.html` têm uma lista (CSP, no `<meta>` do alto) do que a página pode rodar e com quem pode conversar. Endereço novo de script, foto ou banco precisa entrar nessa lista, senão o navegador barra. O `<script>` em linha do site é liberado por um código sha256: mudou uma letra dele, mude o código (o console do navegador mostra o novo). O arquivo `_headers` traz os outros cabeçalhos e só vale na Cloudflare Pages.
- O `index.html` da raiz só redireciona para `v9/` (quem abre o endereço principal cai na versão atual).
- As outras páginas do repositório (`rascunho-inicial.html`, que era a página da raiz, `v2/`, `versao-anterior.html`) são rascunhos antigos. A base é a V9; a V8 fica em `v8/` para comparar.

## O que é

Site de pedidos de uma marmitaria saudável de Maringá (PR). A pessoa escolhe as marmitas, vê o total com os descontos, marca a entrega e **envia o pedido pronto pelo WhatsApp**. Não há pagamento no site. O público é praticamente 100% celular.

## Como rodar

```
git clone https://github.com/victorsquisati/monte-sua-marmita
cd monte-sua-marmita/v9
npx serve
```

## Telas

1. **Início:** aviso "Aberto agora" ou "Fechado agora" (com a próxima abertura ou o recado do dono), Cardápio, Personalizadas, Pronta entrega e "Pedir de novo" (só depois do primeiro pedido naquele celular).
2. **Cardápio:**
   - Combos: 4, com 5 marmitas cada, em P, M e G. Cada tamanho leva o mesmo peso de carbo e de proteína (P 100 g, M 150 g, G 200 g) e sempre 80 g de legumes; o card e a tela Personalizar mostram esses gramas.
   - Pratos fechados: omelete, fricassê e 2 escondidinhos.
   - Personalizar combo: tirar ou trocar itens, em uma marmita ou nas cinco.
   - Monte o seu: um passo por vez (tamanho, carboidrato, proteína e extras), com carbo extra (um, o cliente escolhe qual), opção sem legumes, calorias somadas enquanto monta (valor de cada ingrediente no painel) e favoritas (salvas pela sacola).
   - Taxa de entrega por cidade, cobrada em cada entrega (padrão: R$ 10 Maringá e região, R$ 15 Sarandi), e retirada no local sem taxa. Valores e endereço de retirada no painel.
3. **Personalizadas:** para quem já tem dieta do nutri ou personal. Poucas perguntas e mensagem pronta. Não mostra preço: o orçamento é feito no WhatsApp, onde a pessoa anexa a dieta.
4. **Pronta entrega:** marmitas congeladas e brownie, com entrega no mesmo dia. Com a loja fechada, a lista fica parada e não dá para pôr na sacola.
5. **Sacola:** itens, entrega, pagamento, cupom, alergias, conferência e envio.
6. **Depois do envio:** resumo do pedido e botão para abrir o WhatsApp de novo.

## Regras do pedido

- Os valores abaixo são o padrão de `dados.js`; o dono muda pelo painel.
- **Desconto por quantidade de marmitas:** 10 = 2%, 15 = 4%, 20 = 6%.
- **Pix:** mais 3%, calculado depois do desconto por quantidade.
- **Troca no combo:** tirar não muda o preço; trocar soma a diferença. Regra provisória, falta o cliente aprovar.
- **Cupom:** só vai escrito na mensagem. O site não valida.
- **Pagamento:** Pix, crédito, débito, VR, Alelo, Coop Certo e Ticket. É só informado, menos o Pix: o site mostra um QR Code e um código copia e cola com o valor do pedido (`v9/pix.js`). O site não sabe se foi pago; a pessoa manda o comprovante no WhatsApp.
- **Encomenda:** entrega a partir do dia seguinte, das 12h às 14h ou das 18h30 às 20h. Se o dono marcar um horário de corte, depois dele a primeira data passa a ser o outro dia. Só aparecem os dias da semana com entrega, e as datas sem entrega (feriados, folgas) ficam bloqueadas.
- **Loja aberta ou fechada:** o dono escolhe no painel entre abrir e fechar na mão, todo dia, ou pelo horário (dias da semana e hora de abrir e de fechar, com "fechar por hoje" e "abrir hoje" para exceções). Com a loja fechada, ele escolhe se o site deixa agendar para os próximos dias ou não aceita pedido nenhum.
- **Em dias diferentes:** a pessoa marca no calendário os dias que quiser (até `MAX_DIAS`, hoje 4) e escolhe quantas unidades de cada item vão em cada dia. Combo vai inteiro. Só deixa enviar quando todo item tem dia e nenhum dia fica vazio. A mensagem lista o que chega em cada data.
- **Máximo:** 99 unidades iguais por item.

## Onde mexer

- Cardápio, preços, WhatsApp, descontos, horários e regras ficam em `dados.js` (`LOJA_PADRAO`). O painel salva por cima disso, e `loja.js` junta os dois (`juntaLoja`) no objeto `LOJA`, que o `app.js` lê no começo, no bloco **CONFIGURAÇÃO**. Produto com `oculto: true` não aparece no site. `PROVISORIO` marca os preços ainda não confirmados (pratos, pronta entrega e tamanho G), que aparecem com "a confirmar". `EMPRESA` (CNPJ e contato) aparece no aviso de privacidade quando for preenchido. `MAX_PEDIDO` (150 marmitas, a confirmar) é o teto de um pedido pelo site; `PEDIDO_MINIMO` (R$, hoje 0 = sem mínimo) bloqueia pedidos abaixo do valor.
- **Ao publicar:** troque o número do `?v=` em `v9/index.html` (4 lugares) e em `admin/index.html` (4 lugares). Sem isso, por alguns minutos o celular pode misturar arquivo novo com velho.
- **Campo novo em `dados.js`:** suba o `versao`. Um painel esquecido aberto, de antes da mudança, para de salvar e pede para abrir de novo, em vez de apagar o campo que ele não conhece. A trava olha o `versao` que está no banco: se o campo entrar por SQL, grave o `versao` novo junto com ele.
- **Pedido enviado:** 12 horas depois de tocar em enviar, a sacola se esvazia sozinha, ao abrir ou voltar para o site (`venceu()` e `fimPedido()`). Se o cliente mexer em qualquer coisa do pedido depois de enviar, ele vale como pedido novo e nada é apagado. Se o dono mudar preço ou item com o site aberto, a sacola recarrega antes da conferência (`LOJA_MUDOU`).
- `contas()` calcula o total. `mensagem()` monta o texto do WhatsApp.
- Os dados do cliente ficam só no aparelho dele, em `localStorage`, com o prefixo `ddm.` (sacola, último pedido, nome, endereço, entrega, pagamento); nada disso vai para o banco. O banco guarda só os dados da loja, e o site guarda a última cópia lida em `ddm.lojaCache`, para abrir mesmo se o banco não responder. Sem o endereço do Supabase em `loja.js`, o painel volta ao modo demonstração e grava em `ddm.loja`. O aviso "Privacidade" (rodapé, sacola e Personalizadas) explica isso para o cliente; o texto é rascunho e precisa da revisão dos sócios.
- Endereço na sacola: CEP em destaque, depois rua, número, complemento (opcional), bairro e cidade. Ao digitar os 8 números do CEP, `buscaCep()` consulta o ViaCEP (viacep.com.br, gratuito e sem chave) e preenche rua, bairro e cidade. Se o CEP não existir ou a consulta falhar, a pessoa preenche à mão. `endereco()` junta tudo numa linha para a conferência e o WhatsApp.
- Fotos: `img/cliente/` são as reais; `img/comida/` são ilustrativas, a trocar quando chegarem as reais.

- `FICHA` guarda restrições, proteína e "Mais pedido". Está vazia até o cliente confirmar, e sem ela essas partes não aparecem. Não preencher por suposição: erro sobre glúten ou lactose pode fazer mal.
- Combo personalizado: as mudanças viajam na chave do item (`leMods`, `escreveMods`, `precoCombo`).
- Poses do mascote: `img/bolota/v9/`, trocadas por `pose()`.

## Pronto

Fluxo completo até a mensagem do WhatsApp, descontos, calendário, divisão de entregas, conferência, "Pedir de novo", personalizar combo, favoritas e layout de 320 a 1280 px. Testado em navegador automatizado.

Painel do dono (com login e banco): abrir e fechar a loja, na mão ou pelo horário; Monte a sua (preço por proteína e tamanho; carboidratos com acréscimo, proteínas e extras, com foto, ocultar, ordem e exclusão); criar, editar, ocultar, ordenar e excluir combos, pratos e itens de pronta entrega, com foto reduzida no próprio celular e guardada no Supabase (na pronta entrega, o dono marca se o item conta como marmita ou não, como um doce ou uma bebida); dias de entrega, horário de corte, datas sem entrega e horários; WhatsApp, empresa, formas de pagamento, Pix, faixas de desconto, limites, gramas e avisos de "a confirmar"; baixar e carregar uma cópia de tudo.

## Falta

**Depende do cliente**
- Número do WhatsApp. Hoje está vazio, então o envio abre sem destinatário.
- Preços finais. Os do tamanho G, dos pratos fechados e da pronta entrega são provisórios.
- Calorias de cada combo em P, M e G. Hoje só existe uma faixa por combo, posta no M; P e G mostram "calorias a confirmar".
- Foto do brownie (hoje aparece um ícone no lugar).
- Calorias das marmitas montadas.
- Fotos de omelete, escondidinhos, brownie e parte dos ingredientes. Confirmar se as fotos do combo Bem-Estar e do fricassê são dos pratos certos.
- Fontes da marca e cerca de 10 dietas de exemplo em PDF.
- Confirmar: pronta entrega junto com encomenda vai na data escolhida (ou no dia em que a pessoa colocar, quando divide)?

- Aprovar: pronta entrega no mesmo dia e troca de itens no combo.
- Quais pratos são sem lactose, sem glúten, vegetarianos ou low carb; proteína de cada um; o mais pedido.

**Para construir**
- Testar em iPhone e Android reais.
- Acabamento da entrega: domínio, ícone na tela do celular, prévia do link e QR code.
- No lançamento: tirar o `noindex` e os rascunhos antigos.

**Em estudo, ainda não combinado com o cliente**
- Painel do dono: **primeiro desligar o cadastro aberto** no Supabase (Authentication > Sign In / Providers > "Allow new users to sign up"), senão um estranho pode criar a conta com o e-mail de um dono antes dele. Depois criar as contas dos donos e colocar os e-mails na tabela `donos`. Depois: "Esqueci a senha" por e-mail (quando o site tiver o endereço definitivo) e, se quiserem, guardar os pedidos.
- Ler o PDF da dieta e já preencher a mensagem.
- Cartão fidelidade.

## Visual

- Premium com humor, limpo e com pouco texto. O cliente pediu menos texto e mais fotos dentro do cardápio.
- Creme no fundo, verde-escuro nos botões, mostarda nos detalhes. Lilita One só nos títulos.
- O mascote é um kettlebell. Reage ao pedido só com poses, sem falas.
- Já descartado: combos que abrem ao toque, montar a semana dia a dia, escolher por objetivo e foto dentro do botão Cardápio.
