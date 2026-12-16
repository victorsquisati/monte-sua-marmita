# Dias de Marmita · Site de pedidos

Escopo para quem vai ajudar a construir. Situação em 16/12/2026.

- **Ver no ar:** https://victorsquisati.github.io/monte-sua-marmita/v8/
- **Código:** `v8/index.html` (HTML, CSS e JavaScript num arquivo só, sem framework e sem build)
- As outras páginas do repositório (`index.html`, `v2/`, `versao-anterior.html`) são rascunhos antigos. A base é a V8.

## O que é

Site de pedidos de uma marmitaria saudável de Maringá (PR). A pessoa escolhe as marmitas, vê o total com os descontos, marca a entrega e **envia o pedido pronto pelo WhatsApp**. Não há pagamento no site. O público é praticamente 100% celular.

## Como rodar

```
git clone https://github.com/victorsquisati/monte-sua-marmita
cd monte-sua-marmita/v8
npx serve
```

## Telas

1. **Início:** Cardápio, Personalizadas, Pronta entrega e "Pedir de novo" (só depois do primeiro pedido naquele celular).
2. **Cardápio:**
   - Combos: 4, com 5 marmitas cada, em P, M e G.
   - Pratos fechados: omelete, fricassê e 2 escondidinhos.
   - Monte o seu: tamanho, carboidrato, proteína e extras.
3. **Personalizadas:** para quem já tem dieta do nutri ou personal. Poucas perguntas e mensagem pronta. Não mostra preço: o orçamento é feito no WhatsApp, onde a pessoa anexa a dieta.
4. **Pronta entrega:** marmitas congeladas e brownie, com entrega no mesmo dia.
5. **Sacola:** itens, entrega, pagamento, cupom, conferência e envio.

## Regras do pedido

- **Desconto por quantidade de marmitas:** 10 = 2%, 15 = 4%, 20 = 6%.
- **Pix:** mais 3%, calculado depois do desconto por quantidade.
- **Cupom:** só vai escrito na mensagem. O site não valida.
- **Pagamento:** Pix, crédito, débito, VR, Alelo, Coop Certo e Ticket. É só informado, ninguém paga pelo site.
- **Encomenda:** entrega a partir do dia seguinte, das 12h às 14h ou das 18h30 às 20h.
- **Pedido grande:** pode ser dividido em entregas semanais (2 a 4), com a quantidade de cada uma.
- **Máximo:** 99 unidades iguais por item.

## Onde mexer

- No começo do `<script>` há um bloco **CONFIGURAÇÃO** com WhatsApp, descontos, horários, cardápio, preços e extras. `PROVISORIO = true` marca os preços ainda não confirmados.
- `contas()` calcula o total. `mensagem()` monta o texto do WhatsApp.
- Os dados ficam só no aparelho da pessoa, em `localStorage`, com o prefixo `ddm.` (sacola, último pedido, nome, entrega, pagamento). Não há servidor nem banco.
- Fotos: `img/cliente/` são as reais; `img/comida/` são ilustrativas, a trocar quando chegarem as reais.

## Pronto

Fluxo completo até a mensagem do WhatsApp, descontos, calendário, divisão de entregas, conferência, "Pedir de novo" e layout de 320 a 768 px. Testado em navegador automatizado.

## Falta

**Depende do cliente**
- Número do WhatsApp. Hoje está vazio, então o envio abre sem destinatário.
- Preços finais. Os do tamanho G, dos pratos fechados e da pronta entrega são provisórios.
- Calorias das marmitas montadas.
- Fotos de omelete, escondidinhos, brownie e parte dos ingredientes. Confirmar se as fotos do combo Bem-Estar e do fricassê são dos pratos certos.
- Fontes da marca e cerca de 10 dietas de exemplo em PDF.
- Confirmar: sacola com pronta entrega e encomenda chega toda na data escolhida?

**Para construir**
- Testar em iPhone e Android reais.
- Acabamento da entrega: domínio, ícone na tela do celular, prévia do link e QR code.
- No lançamento: tirar o `noindex` e os rascunhos antigos.

**Em estudo, ainda não combinado com o cliente**
- Painel para os sócios mudarem preços e cardápio sozinhos. Precisaria de servidor e login.
- Ler o PDF da dieta e já preencher a mensagem.
- Cartão fidelidade.

## Visual

- Premium, limpo e com pouco texto. O cliente pediu menos texto e mais fotos dentro do cardápio.
- Creme no fundo, verde-escuro nos botões, mostarda nos detalhes. Lilita One só nos títulos.
- O mascote é um kettlebell e aparece pouco.
- Já descartado: combos que abrem ao toque, montar a semana dia a dia, escolher por objetivo e foto dentro do botão Cardápio.
