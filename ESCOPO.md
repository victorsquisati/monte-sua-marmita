# Dias de Marmita · Site de pedidos

Escopo para quem vai ajudar a construir. Situação em 17/12/2026.

- **Ver no ar (atual):** https://victorsquisati.github.io/monte-sua-marmita/v9/
- **Ver com dados de exemplo:** https://victorsquisati.github.io/monte-sua-marmita/v9/?exemplo (filtros, proteína e "Mais pedido" com dados inventados)
- **Código:** em `v9/`, sem framework e sem build: `index.html` (as telas), `estilo.css` (a aparência) e `app.js` (a lógica e a configuração)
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

1. **Início:** Cardápio, Personalizadas, Pronta entrega e "Pedir de novo" (só depois do primeiro pedido naquele celular).
2. **Cardápio:**
   - Combos: 4, com 5 marmitas cada, em P, M e G. Cada tamanho leva o mesmo peso de carbo e de proteína (P 100 g, M 150 g, G 200 g) e sempre 80 g de legumes; o card e a tela Personalizar mostram esses gramas.
   - Pratos fechados: omelete, fricassê e 2 escondidinhos.
   - Personalizar combo: tirar ou trocar itens, em uma marmita ou nas cinco.
   - Monte o seu: um passo por vez (tamanho, carboidrato, proteína e extras), com repetir e favoritas.
3. **Personalizadas:** para quem já tem dieta do nutri ou personal. Poucas perguntas e mensagem pronta. Não mostra preço: o orçamento é feito no WhatsApp, onde a pessoa anexa a dieta.
4. **Pronta entrega:** marmitas congeladas e brownie, com entrega no mesmo dia.
5. **Sacola:** itens, entrega, pagamento, cupom, alergias, conferência e envio.
6. **Depois do envio:** resumo do pedido e botão para abrir o WhatsApp de novo.

## Regras do pedido

- **Desconto por quantidade de marmitas:** 10 = 2%, 15 = 4%, 20 = 6%.
- **Pix:** mais 3%, calculado depois do desconto por quantidade.
- **Troca no combo:** tirar não muda o preço; trocar soma a diferença. Regra provisória, falta o cliente aprovar.
- **Cupom:** só vai escrito na mensagem. O site não valida.
- **Pagamento:** Pix, crédito, débito, VR, Alelo, Coop Certo e Ticket. É só informado, ninguém paga pelo site.
- **Encomenda:** entrega a partir do dia seguinte, das 12h às 14h ou das 18h30 às 20h.
- **Em dias diferentes:** a pessoa marca no calendário os dias que quiser (até `MAX_DIAS`, hoje 4) e escolhe quantas unidades de cada item vão em cada dia. Combo vai inteiro. Só deixa enviar quando todo item tem dia e nenhum dia fica vazio. A mensagem lista o que chega em cada data.
- **Máximo:** 99 unidades iguais por item.

## Onde mexer

- No começo do `app.js` há um bloco **CONFIGURAÇÃO** com WhatsApp, descontos, horários, cardápio, preços e extras. `PROVISORIO` marca os preços ainda não confirmados (pratos, pronta entrega e tamanho G), que aparecem com "a confirmar". `EMPRESA` (CNPJ e contato) aparece no aviso de privacidade quando for preenchido. `MAX_PEDIDO` (150 marmitas, a confirmar) é o teto de um pedido pelo site; `PEDIDO_MINIMO` (R$, hoje 0 = sem mínimo) bloqueia pedidos abaixo do valor.
- `contas()` calcula o total. `mensagem()` monta o texto do WhatsApp.
- Os dados ficam só no aparelho da pessoa, em `localStorage`, com o prefixo `ddm.` (sacola, último pedido, nome, endereço, entrega, pagamento). Não há servidor nem banco. O aviso "Privacidade" (rodapé, sacola e Personalizadas) explica isso para o cliente; o texto é rascunho e precisa da revisão dos sócios.
- Endereço na sacola: CEP em destaque, depois rua, número, complemento (opcional), bairro e cidade. Ao digitar os 8 números do CEP, `buscaCep()` consulta o ViaCEP (viacep.com.br, gratuito e sem chave) e preenche rua, bairro e cidade. Se o CEP não existir ou a consulta falhar, a pessoa preenche à mão. `endereco()` junta tudo numa linha para a conferência e o WhatsApp.
- Fotos: `img/cliente/` são as reais; `img/comida/` são ilustrativas, a trocar quando chegarem as reais.

- `FICHA` guarda restrições, proteína e "Mais pedido". Está vazia até o cliente confirmar, e sem ela essas partes não aparecem. Não preencher por suposição: erro sobre glúten ou lactose pode fazer mal.
- Combo personalizado: as mudanças viajam na chave do item (`leMods`, `escreveMods`, `precoCombo`).
- Poses do mascote: `img/bolota/v9/`, trocadas por `pose()`.

## Pronto

Fluxo completo até a mensagem do WhatsApp, descontos, calendário, divisão de entregas, conferência, "Pedir de novo", personalizar combo, favoritas e layout de 320 a 1280 px. Testado em navegador automatizado.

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

- Aprovar: pronta entrega no mesmo dia, troca de itens no combo e retirada no local.
- Quais pratos são sem lactose, sem glúten, vegetarianos ou low carb; proteína de cada um; o mais pedido.

**Para construir**
- Testar em iPhone e Android reais.
- Acabamento da entrega: domínio, ícone na tela do celular, prévia do link e QR code.
- No lançamento: tirar o `noindex` e os rascunhos antigos.

**Em estudo, ainda não combinado com o cliente**
- Painel para os sócios mudarem preços e cardápio sozinhos. Precisaria de servidor e login.
- Ler o PDF da dieta e já preencher a mensagem.
- Cartão fidelidade.

## Visual

- Premium com humor, limpo e com pouco texto. O cliente pediu menos texto e mais fotos dentro do cardápio.
- Creme no fundo, verde-escuro nos botões, mostarda nos detalhes. Lilita One só nos títulos.
- O mascote é um kettlebell. Reage ao pedido só com poses, sem falas.
- Já descartado: combos que abrem ao toque, montar a semana dia a dia, escolher por objetivo e foto dentro do botão Cardápio.
