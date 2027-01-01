# Compass One — regras do projeto

App de finanças pessoais em pt-BR. React + Vite + TypeScript, Supabase, deploy na Vercel.

Verificação antes de qualquer commit:

```bash
npx tsc -b && npx oxlint src && npx vite build
```

---

## Contraste sobre fundo azul (WCAG AA)

Mínimo **4.5:1** para texto. As cores da paleta padrão (`#16a34a`, `#dc2626`,
`#4ade80`, `#fbbf24`) **não** atendem sobre azul — foram medidas e reprovam.

### A regra que sustenta tudo

> **Nenhum fundo azul que carregue valor colorido ou label secundário
> pode ser mais claro que `#1e40af`.**

A segunda metade da frase importa. Onde há **só branco puro** — cabeçalho de
seção, navegação, botão, telas de login —, `#1a56db` (6,2:1) e `#2563eb`
(5,2:1) passam e devem ficar como estão. Escurecê-los repintaria a identidade
visual do app inteiro sem ganho nenhum de acessibilidade. O que não passa sobre
esses dois é label em opacidade reduzida: `rgba(255,255,255,0.75)` dá 4,4:1 e
3,6:1.

Com a regra, uma paleta única passa em todos os fundos escuros do app:

| Uso | Cor | Pior caso medido |
|---|---|---|
| Texto geral | `#ffffff` | 6,7:1 |
| Receitas / positivos | `#86efac` | 4,8:1 |
| Despesas / negativos | `#fdba74` (laranja; era o rosa `#fecaca` até 24/10/2026) | 5,2:1 |
| Destaque / alerta | `#fde047` | 5,1:1 |
| Labels secundários | `rgba(255,255,255,0.75)` | 5,1:1 |

Sobre **azul claro** (`#bfdbfe`, `#93c5fd`) a paleta inverte:

| Uso | Cor | Ratio |
|---|---|---|
| Texto geral | `#1e3a8a` | 5,7:1 |
| Receitas | `#14532d` | 5,1:1 |
| Despesas | `#7f1d1d` | 5,6:1 |
| Labels | `rgba(15,23,42,0.7)` | — |
| Branco | **nunca** | 1,4:1 |

Sobre **cinza** (tema "Sem Planejamento"): usar `#475569 → #334155`. Cinzas mais
claros não deixam a hierarquia de opacidade funcionar — em `#64748b`, mesmo
`rgba(255,255,255,0.75)` reprova.

Os tokens estão em [`src/utils/cores.ts`](src/utils/cores.ts), cada um com o
ratio medido ao lado.

### Sobre fundo claro, cuidado com o âmbar

O âmbar rotula estados no app — "A receber", "Pendente", "Faltou". Os dois tons
que existiam reprovavam como texto: `#f59e0b` dá 1,95:1 e `#d97706` dá 2,90:1
sobre o fundo do app. O token vale **`#b45309`** (4,6:1).

`#fbbf24` continua nas barras: elemento gráfico segue o limite de 3:1.

Fica pendente e não medido: `#16a34a` sobre branco dá **3,13:1** e reprova como
texto. São 77 usos, fora do recorte "fundo azul" desta rodada.

### Como medir

**Em gradiente, o limite é o extremo mais claro, não a média.** Medir pela média
superestima e foi o erro do briefing original de auditoria — vários ratios lá
estavam inflados (branco sobre `#1e3a8a` é 10,4:1, não 15:1).

Barras, ícones e elementos puramente gráficos seguem o limite de 3:1, não 4,5:1.

### Antes de trocar uma cor

Medir primeiro. Várias combinações do app já passavam e não precisavam mudar —
trocá-las só custaria identidade visual. Mudança de cor sem ratio medido antes e
depois não entra.

---

## Congelado

**Lançamentos (banco e dinheiro) e Radar Financeiro estão fechados desde
10/09/2026.** Só entra correção de bug comprovado; funcionalidade nova e
mudança de design, não.

O motivo não é burocrático. As três telas passaram por uma rodada longa de
acerto de cálculo — conciliação na abertura do mês, fixa vencida, variável por
categoria, cenário de previsão — e hoje concordam entre si **por construção**,
porque compartilham as funções de [`saldoConta.ts`](src/utils/saldoConta.ts) e
[`realizadoMes.ts`](src/utils/realizadoMes.ts). Cada regra abaixo tem o número
medido que a motivou; mexer ali sem reler arrisca reabrir divergência que
custou um dia inteiro para fechar.

Antes de tocar em cálculo dessas telas: rodar as provas com
`npx jiti` e conferir que Lançamentos e Radar continuam dando o mesmo número
para o mesmo mês.

**Fora do congelamento**, por decisão do mesmo dia: Planejamento, Simulador (a
ser revisado em detalhe), a aba "Resumo mensal" — que vai virar um painel
dinâmico e por isso não teve o saldo por conta corrigido — e o mobile, que só
será atacado depois do web.

---

## Decisões de produto registradas

**Conciliação** (saldo informado × saldo calculado) existe apenas no **extrato
bancário e no dinheiro**. Radar Financeiro e Resumo Mensal são telas de consulta,
não de edição — não levam conciliação. Decidido em 29/08/2026; não reabrir sem
pedido explícito.

**Categoria fixa só conta quando confirmada.** Não presumir que débito
automático de mês passado aconteceu. Havia esse atalho — `automatica &&
mesPassado` — e ele fazia o Radar discordar da conciliação sobre o mesmo mês:
uma fixa de R$ 25,00 nunca marcada aparecia como paga num lado e não no outro,
e o saldo divergia do extrato. Débito automático falha, muda de valor e é
cancelado; presumir esconde isso. Decidido em 31/08/2026.

**O automático NÃO se marca mais sozinho** (05/11/2026, Guilherme: "deve vir
desmarcado no Início e Lançamento; ao conferir no Início, marcar os dois; se
foi feito no Lançamento, faz a conferência no Início"). Débito, recebimento
e fatura em débito automático, vencidos e sem marca, ficam "A conferir" no
quadro da Início (fora das contas da semana, que só os recebem com "Não
saiu"). Tocar na bolinha grava `fixasConsolidadas` (a bolinha de
Lançamentos) e o conferido; desfazer tira os dois (`tirarPagamento`); marcado
em Lançamentos aparece conferido. `ConfirmarDebitoAutomatico` só arruma
marcas (conta errada, dia futuro). Revê o parágrafo abaixo e o do
recebimento automático: o resto deles é histórico. `prova112` (9).
**O valor digitado numa fixa NÃO confirmada acompanha o plano** (16/11/2026,
relatado pelo Guilherme: o 13º da Pricila passou de 2 parcelas para 1, o plano
de novembro foi a 12.051,57 e Lançamentos seguia com "A receber +R$ 5.774,00").
Editar a fixa em Lançamentos (dia, descrição) gravava o valor do campo em
`fixasValorOverride` mesmo sem mudar, e a linha virava foto do plano antigo.
Hoje valor igual ao plano não grava; outro grava com o plano daquele momento
(`fixasValorBase`); mudou o plano, o digitado sai (`ConfirmarDebitoAutomatico`,
do mês corrente em diante) e a linha volta ao plano. Confirmada, vale o real.
Digitado antes da regra (sem base) e não confirmado também sai. Fatura fora.
[`valorDigitadoFixa.ts`](src/utils/valorDigitadoFixa.ts); `prova121` (10).
**Conta FIXA paga no cartão já entra LANÇADA na fatura** (05/11/2026,
Guilherme: "muito parecido com o débito automático do banco"; antes só as
parcelas apareciam). Na fatura EM ABERTO, no começo do ciclo, como as
parcelas: no dia cadastrado ou, sem dia, no dia seguinte ao fechamento; valor
do plano no mês em que a compra conta (`mesDoGastoNoCartao`); sem plano, não
lança. Uma vez por categoria e fatura (`fixasLancadas`; apagada não volta;
lançada à mão só marca); id `fixa-<cat>-<AAAA-MM>`, `fixaId` no lançamento.
O cadastro EXIGE o cartão da fixa de cartão (guardado em `contaDebitoId`, sem
migração; com um cartão só, vale ele) e tem o dia, opcional. Conferir (a
bolinha) uma fixa sem dia avisa; mudar a data da compra grava o dia na
categoria (só o administrador). Fatura passada não se mexe. Nenhum número da
previsão muda: ela já contava `plano − o que está nas faturas`. Regras em
[`fixaNoCartao.ts`](src/utils/fixaNoCartao.ts), `LancarFixasNoCartao` no
AppShell; `prova113` (16).
**Fixa lançada sozinha só soma depois de CONFERIDA** (05/11/2026,
Guilherme: "somente devem somar quando forem conferidas, porque no extrato
real elas ainda não aparecem; mesmo com dia"). Na tela da fatura
(computador e celular), a fixa com `fixaId` e sem a bolinha sai da lista, do
"Lançado no Compass" e da conferência, e fica no acordeão fechado
"Lançamentos fixos programados" no topo (desenho do "Lançamentos futuros" do
Banco), com a bolinha para conferir; conferida, entra como qualquer compra.
Só a tela separa (`separarProgramadas`): o lançamento segue gravado e a
previsão não muda. No mesmo dia, cada compra da fatura ganhou a etiqueta
**Fixa** / **Variável** pelo cadastro (`fixaOuVariavel`; sem cadastro ou
ambígua, nada). `FcProgramadas.tsx`; `prova114` (16).
**"Não vai ocorrer neste mês"** (05/11/2026, Guilherme: fixa no plano que
neste mês não acontece, sem "x" nem excluir em Lançamentos). Na edição da
fixa de banco ou dinheiro (computador e celular), o botão grava
`fixasNaoOcorre[id]` no mês da conta e tira a marca de paga; a linha fica
riscada ("Não vai ocorrer em [mês] · o plano segue") e o mesmo botão vira "Voltar
a contar neste mês". Sai da cascata, da previsão (`detalharProjecaoDaConta`,
logo do Radar, da Início e das contas a pagar) e do quadro de débito
automático; o plano não muda. No Radar (mesmo dia, pedido dele), a linha
mostra o plano e diz "não vai ocorrer" ("plano R$ X neste mês"),
e o grupo a trata como resolvida, como a fixa paga (`ForaDoMesContexto`).
`fixaNaoOcorre` em `fixasDoMes.ts`; `prova115` (19).
**Débito automático se confirma SOZINHO no dia do vencimento** (18/10/2026,
decisão do Guilherme: "débito automático pode já ser confirmada, e pegamos a
diferença no valor da conta na tela inicial"). Revê o parágrafo acima só
para a fixa de banco com `formaPagamento: 'automatico'`. A confirmação é
GRAVADA, não presumida na leitura: `ConfirmarDebitoAutomatico` (no AppShell)
marca `fixasConsolidadas[id] = true` pelo mesmo `confirmarPagamento` do
"Pagar", na conta de `contaDoPagamento`, e todas as telas leem como sempre.
Só o mês corrente, do dia 1 até hoje (dia útil, a regra de `diaDaFixa`);
mês fechado não se mexe. Desmarcada pela pessoa (`false`) não volta. Fatura
em débito automático entra desde 19/10 (ver "Contas da semana" abaixo). Débito que falhou ou mudou de valor aparece na conferência do
saldo dos bancos da Início. Regras em
[`debitoAutomatico.ts`](src/utils/debitoAutomatico.ts); `prova77` (10).
**A confirmação cai na conta que aparece em Lançamentos** (26/10/2026,
relatado pelo Guilherme: "Cotas Sicredi" com ✓ na Início e sem linha em
Lançamentos > Banco). Conta de débito que é INVESTIMENTO ou foi excluída
cai na preferida em `contaDoPagamento` e `contaDaFixaNoMes`, como o motor
já fazia (`debitoOuPadrao`). Antes a marca ia para o investimento: Banco
não o lista, e o débito saía do saldo dele, não do disponível. Marca do mês
corrente gravada assim volta sozinha para a conta certa
(`marcasForaDoLugar`, no `ConfirmarDebitoAutomatico`); mês fechado não se
mexe. `prova97` (14).
**Dia futuro não se marca como pago** (mesmo dia, regra dele: "somente
dia passado ou hoje"; a Cotas movida de 26 para 27 sumiu do quadro). Em
Lançamentos a bolinha do dia futuro fica tracejada e não marca; fixa paga
movida para depois de hoje perde a marca; e automática paga num dia que não
chegou perde a marca e o "conferido" sozinha (`automaticasPagasNoFuturo`),
volta a "Agendado" e se confirma no dia; o mesmo com "não saiu" num dia que não chegou, e desmarcar em dia futuro só tira a marca. `prova97` (22). O campo Dia da folha do celular mostra o dia da
semana ("27/10 ter"), como o painel do computador.
Na Início (18/10/2026, pedido dele), o quadro **"Débitos automáticos"** fica
ao lado de "Confira seus saldos" (no celular, embaixo) e NÃO some: os
vencidos até hoje pedem Confere / Outro valor (`fixasValorOverride`) / Não
saiu (`fixasConsolidadas = false`, volta para as contas a pagar); os que
vencem depois aparecem como "agendado"; sem nenhum, diz que não há. Conferido
em `debitosConferidos` do mês (`debitosDoMes`, `DebitosAutomaticosCard`).
O grupo "Conferidos · N" é um acordeão RECOLHIDO (19/10/2026, pedido dele:
"para não ocupar tanto a tela"), no celular e, no mesmo dia, no computador.
Em 20/10/2026 (pedido dele) o quadro voltou a se chamar **"Débito
automático"**. Os "Agendados" (vencem depois de hoje, ainda no mês) ficam
SEMPRE à vista, sem acordeão (mesmo dia, pedido dele: "Agendado do mês
sempre visível"; uma versão recolhida foi recusada); só os conferidos
recolhem. O quadro é só do mês corrente: a fatura entra pelo mês em que
VENCE. As notas que dizem "Automáticos do mês" são histórico.

**Recebimento automático também se confirma sozinho** (18/10/2026,
regra do Guilherme: "tudo que é recebimento e pagamento que não depende de
movimentação manual, entra ou sai de forma automática e o usuário só precisa
confirmar"). Toda receita FIXA que cai no banco (salário, aluguel recebido)
se marca recebida no dia, pelo mesmo `ConfirmarDebitoAutomatico`; receita em
dinheiro não. O quadro da Início virou **"Automáticos do mês"**, com as
entradas em verde e "Não caiu" no lugar de "Não saiu". `ehAutomatica` em
`debitoAutomatico.ts`. E o **"Está diferente"** de "Confira seus saldos",
quando a conta tem fixa ou fatura vencida e não marcada, mostra antes essa
lista com "Marcar em Lançamentos" e "Não, o saldo é outro"
(`naoMarcadasDaConta`, as linhas da projeção): o saldo digitado vence como
saldo atual, e o que não foi marcado entraria ou sairia DUAS vezes no saldo
previsto (análise da chegada v3, C1). `prova80` (19).

**"Pagar" nas contas da semana da Início do computador** (18/10/2026,
pedido do Guilherme). A mesma janela do Lançar do celular,
`PagarContaDialog` (central no computador, folha no celular): grava
`fixasConsolidadas` pelo `confirmarPagamento`, na conta de
`contaDoPagamento`. Só no mês corrente. A divisão: a Início CONFIRMA o que
o app já prevê (fixas, automáticos, saldos); Lançamentos é onde se lança o
que ele não prevê (variáveis, cartão) e se corrige.
**"Contas da semana" é o que a pessoa paga: PIX, boleto ou dinheiro**
(19/10/2026, Guilherme: "automático é débito automático, contas da semana
deveria ser pix e boleto ou dinheiro"). O débito automático não atrasado
sai da lista (`contasParaPagar`), na Início, no Lançar e no aviso da
Bússola: ele já aparece em "Automáticos do mês" e se confirma sozinho.
Com "Não saiu" ele fica atrasado e volta. Nenhum número muda; o lembrete
e a confirmação automática seguem lendo `contasAVencer`. `prova89` (5).
**A fatura segue o cadastro do cartão** (mesmo dia, Guilherme: "se débito
aparece no automático, se boleto nas contas da semana"). Fatura em débito
automático (`faturaEhAutomatica`) sai das contas da semana, entra em
"Automáticos do mês" (agendada até vencer) e se confirma sozinha no dia
útil do vencimento, no valor lançado na fatura (`totalFatura`), por
`faturasAutomaticas` em `debitoAutomatico.ts`. Revê o "fatura fica fora"
de 18/10. Diferença do banco: "Outro valor"; "Não saiu" volta para as
contas da semana como atrasada. `prova90` (11).
No mesmo dia, pedido dele: "Contas da semana" fica LOGO ABAIXO de "Confira
seus saldos" (o mês futuro segue com "Contas de [mês]" na coluna 2), e os
atalhos redondos (Lançar, Planejamento, Posso comprar?, Radar) saíram da
Início do computador: estão no menu. No celular a fileira saiu da Bússola em 19/10/2026 (pedido
dele): Lançar, Radar e Plano estão na barra de baixo.

**Transferência em Lançamentos** (18/10/2026, pedido dele): banco ↔ banco e
banco ↔ dinheiro, no computador e no celular, sem categoria (grava
"Transferência", fora do realizado). Banco → dinheiro é "Saque", dinheiro →
banco "Depósito"; na carteira vai o nome do banco. Regras em
[`transferencia.ts`](src/utils/transferencia.ts).
**Saque e Depósito são opções próprias** (06/11/2026, Guilherme: "o termo
mais usado é saque; transferência é entre contas"). No banco: Débito · Pix ·
Transferência · Saque (saída) / Depósito (entrada); na carteira: Dinheiro ·
Depósito / Saque. Transferência lista só bancos; Saque e Depósito vão direto
para a carteira (ou o banco, no dinheiro). Gravam a mesma transferência
(`formaPagamento: 'transferencia'`); `saque`/`deposito` só existem na tela
(`ehTransf`, `formasDoLancamento` em `NleShared.tsx`).
**Editar ou excluir uma ponta da transferência mexe nas DUAS** (21/12/2026,
relatado pelo Guilherme: saiu do BB e não entrou no Sicredi). Antes a edição
só mudava a linha aberta: trocar um lançamento para Transferência não criava
a entrada na outra conta, mudar o valor deixava a outra com o velho, e
excluir deixava a outra ponta sozinha. A outra ponta se acha por
`acharEspelho` (`transferencia.ts`: forma, sentido oposto, valor, id mais
perto). `prova146`.
**Na edição da fixa, Dinheiro no lugar do Saque** (28/11/2026, Guilherme:
"Cuidados Pessoais · Unha" é Pix no Sicredi, mas neste mês foi em dinheiro).
Saque e Depósito só no lançamento novo (o "+"); editando uma fixa de banco as
formas são Débito · Pix · Transferência · Dinheiro (`formasDaEdicaoDaFixa`).
Dinheiro grava `fixasContaOverride[id] = 'dinheiro'` no mês (na conta de
origem) e leva para a carteira o que já estava gravado da fixa (paga, valor,
dia, conferido; `moverFixaDeConta`): sai de Banco, aparece em Dinheiro, segue
despesa da categoria. No Dinheiro, Pix/Débito a devolve. Fixa da carteira e
automático não mostram formas. `fixaEmOutraConta.ts`; `prova137` (18).

**Conta de INVESTIMENTO fica fora do disponível** (21/10/2026, pedido do
Guilherme). O tipo `poupanca` aparece como "Investimento" em Configurações
(o banco segue gravando `poupanca`) e não soma no saldo atual, no previsto,
na projeção, no "Confira seus saldos" nem no saldo inicial do Planejamento e
do Simulador: `ehContaDisponivel` em `saldoConta.ts`. Fixa ou categoria com
débito num investimento cai na preferida, como a conta excluída. A conta
segue em Lançamentos com o saldo dela; transferir para ela tira do
disponível, resgatar devolve. No menu (computador e celular) há
"Investimentos" com o selo "Em breve", sem tela ainda.

**A tela de Investimentos** (28/10/2026, pedido do Guilherme, opção B das
prévias em `analises/investimentos/`). Topo com o total investido e o que
aplicou, resgatou e rendeu no ano; gráfico do que já aconteceu (aplicado ×
rendido); a lista com **Aplicar**, **Resgatar** e **Atualizar saldo** À
VISTA em cada investimento (pedido dele: escondidos não); movimentos do mês.
Aplicar e resgatar gravam a MESMA transferência de Lançamentos. Atualizar
saldo grava o informado no campo da caixa de saldo, com a data: a diferença
para o calculado naquele dia é o RENDIMENTO; aplicação depois soma por cima
(passagem própria, `historicoDoInvestimento`, não `saldoFinalConta`).
**Objetivos são SEPARADOS da conta** (escolha dele no card: "às vezes a
pessoa só tem a poupança, mas com objetivos diferentes"): tabela
`objetivos_investimento` (migração 022), o `objetivoId` vai no lançamento do
investimento, e o rendimento se divide pelo saldo de cada objetivo. O
caminho até o objetivo conta só o que se aplica: o Compass NUNCA estima
rendimento futuro. Regras em [`investimentos.ts`](src/utils/investimentos.ts);
`prova104` (37).
No mesmo dia, pedidos dele sobre a prévia: o gráfico fica EM CIMA e a lista
embaixo, em largura inteira; os botões ficam NA LATERAL, um embaixo do outro
(no celular, embaixo, dois por linha); cada objetivo é um cartão com ANEL
(o do grupo do Radar, `AnelGrupo`: quanto do alvo já está lá) e Aplicou ·
Resgatou · Rendeu, o rendimento também em % sobre o que ficou aplicado
(`rendeuPercentual`: rendido ÷ (saldo − rendido)). Sem objetivo, os três
números são da conta.
**Investimentos: rendimento por aplicação e excluir movimento** (06/11/2026,
Guilherme: errou o fluxo, "o dinheiro pode vir de um banco ou de
rendimentos" e "preciso atualizar o saldo de uma ou mais aplicações").
Atualizar saldo pede o saldo de CADA objetivo (vazio não muda) e grava a
diferença como linha `Rendimento` (`rendimento: true`, com o `objetivoId`)
no investimento, sem banco do outro lado; fica fora do realizado, do
"gasto de hoje" e do aplicado da meta. Aplicar pergunta "De onde vem o
dinheiro?": De um banco (a transferência) ou Rendimento (a mesma linha).
No Rendimento, "Pelo saldo atual" (o padrão: a pessoa digita o saldo
da aplicação no app do banco e o Compass mostra "Rendeu R$ X", a
diferença para o saldo dele hoje) ou "Quanto rendeu" (o valor direto).
O saldo informado da conta (o jeito antigo) continua sendo lido. Cada
movimento tem lixeira com confirmação (`ExcluirMovimentoDialog`):
aplicação e resgate levam junto a linha do banco (mesmo dia, valor e
sentido oposto, id mais perto), rendimento antigo limpa o informado do
mês. `exclusaoDoMovimento` em `investimentos.ts`; `prova117` (15).

**Aplicar é guardar: a meta de economia conta o investido** (mesmo dia,
Guilherme: "meta é o mesmo que investir"). A aplicação sai do saldo de
bancos e dinheiro, então o "guardou" (final − inicial) a contava como gasto.
Hoje o aplicado líquido do mês (aplicações − resgates, sem rendimento,
`aplicadoNoMes`) soma no realizado do "Resumo do mês" (Início e Bússola: "Você
já guardou", o % da meta) e no `guardou` dos meses fechados do Planejamento
(`investidoReal`: topo, "Quanto guarda", "Rumo da meta", pílula do cartão).

Consolidação vive no `DadosMes` de cada **conta**, mas a fixa é do **mês**.
Somar percorrendo as chaves do extrato conta a mesma fixa uma vez por conta —
com três contas, triplicava. Usar `resolverFixaDoMes` de
[`utils/fixasDoMes.ts`](src/utils/fixasDoMes.ts), que resolve o mês inteiro de
uma vez.

**Em Lançamentos, só HOJE tem cor própria**: o cabeçalho usa o azul-ESCURO dos
cartões do topo e da barra do rodapé (`#0f2878 → #1e40af`), e as **linhas de
hoje, abertas, ficam em azul-CLARO** (`#bfdbfe → #93c5fd`, `TEMA_LINHAS_HOJE`),
para se diferenciarem da barra. As linhas usam as cores escuras do tema dos
outros dias: texto 5,74, receita 5,05, despesa 5,56, rótulo 4,91 no `#93c5fd`.
No mesmo dia o cabeçalho passou pelo azul médio; os tons reforçados para ele
ficaram — rótulo 80%, saldo `#e2e8f0`, dia da semana 85%, botão "+" 60%, selos
HOJE e FIXA com fundo marinho —, e no escuro passam com mais folga (6,19 /
7,08 / 6,75 / 4,20). **Aberto, o dia passado ou futuro tem conteúdo BRANCO** — o cartão é
branco e só o cabeçalho pinta o cinza, como o acordeão do Radar. Os saldos
inicial e atual dos cartões do topo seguem a paleta do Radar: verde positivo,
vermelho negativo. Dias passados e
futuros usam o mesmo tema CINZA (`#e6ebf1 → #d8dfe8`), com texto escuro, o
mesmo esquema dos grupos do Radar. Decidido pelo Guilherme em 26/09/2026. Antes
eram três cores (passado azul médio, hoje escuro, futuro azul-claro); passado e
futuro agora se distinguem pela posição e pelos rótulos — "Saldo final" ×
"Saldo previsto". No cinza todos os tons do tema ficaram melhores que no
azul-claro de antes, e dois que reprovavam foram corrigidos junto: dia da
semana a 80% (4,85) e botão "+" a 60% (3,07). No **Planejamento** a distinção
temporal foi removida antes, de propósito: lá o que separa os meses é ter ou não
planejamento, não a posição no tempo.

**O computador tem a identidade do celular** (12/10/2026, pedido do Guilherme:
"PC ou mobile precisam lembrar que é o mesmo sistema"). A Início do computador
é a Bússola em duas colunas (topo azul `TOPO_AZUL`, cartões do kit
`components/mobile/ui.tsx`); o `PageHeader`, o `KpiCard` e os grupos do Radar
ganharam o mesmo azul, cantos e sombra — só a moldura no Radar, escolha dele:
barras, faixas e o cinza dos grupos ficaram. **Em Lançamentos (Banco e
Dinheiro) os dias do computador são o `NleExtratoMobile`** (`desktop`): bolinha
de pago, "01/10 quinta · saldo", cartão branco; o formulário segue no painel da
direita. O parágrafo acima sobre os temas de cor dos dias é histórico.
`COR.fundo` NÃO mudou: `textoSuave` no `#f2f5fc` dá 4,36 e reprova.
No topo da Início do computador (13/10/2026, pedido dele), o saldo atual
fica logo abaixo da saudação, e a caixa do saldo final previsto fica embaixo
dos controles, na largura deles: a borda esquerda alinha com a seta do mês.

**A frase do topo da Início compara o mês com a META, não com o plano**
(13/10/2026, pedido do Guilherme: "como o plano pode mudar não faz sentido a
informação atual, mas a meta é inegociável"). Fica embaixo do saldo, não da
saudação. A meta é a "meta de sobra" do Planejamento (`objetivos[mês]`), e a
sobra comparada é saldo final previsto − saldo com que o mês abriu (memória
do Radar; no futuro, `previsaoDoMes`) — no cenário escolhido. Três estados em
[`metaDoMes.ts`](src/utils/metaDoMes.ts), com o corte da receita no Radar:
≥ 100% "Parabéns! Você está dentro da meta de R$ X", 80–99% "perto · faltam
R$ Y", abaixo de 80% "abaixo · faltam R$ Y"; mês fechado e futuro falam no
passado e no "deve". Sem meta, "Defina uma meta de sobra para [mês]" abre o
Planejamento. A Bússola do celular segue com o `STATUS_HERO`.

**A meta é de RESULTADO do mês (receitas − despesas), não de saldo final**
(13/10/2026). O Guilherme leu "faltam R$ 3.795,44 para a meta de 2.000"
esperando ~500 — a distância do saldo final previsto (1.478,95) até a meta.
Os dois números estavam certos para réguas diferentes: o mês abria com
3.274,39, então o resultado era −1.795,44. Ficou o resultado, porque é o que
mostra se a pessoa está guardando (o saldo final carrega o mês anterior), e o
nome mudou em toda parte: "Meta de resultado" na barra, na janela (que
explica "não o saldo final"), no celular e no cartão do ano; "Sobra
planejada" do celular virou "Resultado planejado". A frase da Início mostra
o resultado previsto ao lado da meta — "Resultado previsto de R$ X · abaixo
da meta de R$ Y · faltam R$ Z" —, para a conta se explicar sozinha.

**No mesmo dia virou "Meta de economia", em linguagem de pessoa comum**
(Guilherme: "ainda ficou confuso para quem não é da área de finanças"). A
régua é a mesma (receitas − despesas); só as palavras mudaram. A frase diz
"Este mês você deve guardar R$ X. Sua meta é R$ Y: faltam R$ Z", "Está
perto! …", e, com o mês no vermelho, "Este mês você deve gastar R$ X a mais
do que ganha. Sua meta é guardar R$ Y". Mês fechado: "você guardou" /
"gastou a mais do que ganhou". A janela pergunta "Quanto quero guardar por
mês", com o exemplo "ganhou 5.000 e gastou 4.000, guardou 1.000" e "o
dinheiro que já estava na conta não conta". O celular voltou a "Quanto sobra
em [mês]". Não usar "resultado", "receitas" nem "despesas" nesses textos.

**A meta SAIU da Início no mesmo dia; a frase é uma mensagem sem números**
(Guilherme: "são muitos números na mesma tela — saldo atual, saldo previsto,
quanto gastou e a meta"). Os três parágrafos acima sobre a frase da meta são
histórico; a meta continua só no Planejamento (hoje, o campo "Quanto quero guardar" de cada mês).
Embaixo do saldo atual fica uma frase de [`mensagemDoMes.ts`](src/utils/mensagemDoMes.ts),
pelo saldo final previsto do cenário escolhido contra o saldo com que o mês
abriu: final negativo → "Atenção: do jeito que está, o mês termina no
vermelho. Vale segurar os gastos."; final abaixo da abertura → "Cuidado:
este mês você está gastando mais do que ganha."; senão "Muito bem! Você vai
terminar o mês com mais dinheiro do que começou." Mês fechado e futuro têm
versões próprias. Ponto verde, amarelo ou vermelho ao lado. Nenhum número na
frase, de propósito.

**"Resumo do mês" na Início** (23/10/2026, pedido do Guilherme; era
"[mês] até agora"), no computador e no celular, o mesmo `ResumoDoMes`
(`components/mobile/ui.tsx`). Previsto × Realizado: saldo inicial (a
abertura real), receitas, despesas, SALDO FINAL (no lugar do "Resultado"),
e embaixo a meta de economia do mês (`objetivos`, o "Quanto quero guardar")
com o ATINGIMENTO = (saldo final − saldo inicial) ÷ meta, a régua do
"guardou de verdade" do Planejamento. Mês corrente: o previsto termina no
saldo final previsto do topo (`memoria.fechamento`, cenário escolhido) e o
realizado no saldo de hoje. Mês fechado: realizado no fechamento real,
previsto pelo plano (abertura + receitas − despesas planejadas). Mês futuro:
só previsto, de `previsaoDoMes`. Sem meta, "Definir meta ›" abre o
Planejamento; no mês da chegada a meta não aparece. Saiu a linha "Gastos
variáveis: ainda dá…" do quadro (pedido dele). Consequência aceita: na
coluna Realizado, inicial + receitas − despesas não dá o saldo final, porque
a compra no cartão conta na receita/despesa quando acontece e no saldo
quando a fatura é paga. Isso revê a saída da meta da Início de 13/10.
No mesmo dia (pedido dele: "chamar mais atenção, seguindo o modelo desta
tela") o quadro virou um cartão AZUL-ESCURO (`TOPO_AZUL`): "[mês] começou
com" no subtítulo, o saldo final previsto e realizado em caixas
translúcidas de 22px, receitas e despesas em tabela (`#86efac` / `#fecaca`)
e a meta numa caixa com uma barra de atingimento por coluna (histórico, ver
abaixo). Nas caixas, só branco, rótulo a 85%
e `#fecaca`.
Ainda no mesmo dia (Guilherme: "gráfico de atingimento da meta não faz
sentido; pode ter um gráfico planejado × realizado"), as barras de
atingimento saíram e a tabela de receitas e despesas virou um gráfico de
barras, na mesma escala: Planejado vazado (borda branca) e Realizado cheio
em `#86efac` / `#fecaca`, com o valor ao lado. Embaixo do valor da meta
(mesmo dia, pedido dele): "Você já guardou R$ X da meta" (final − inicial
do realizado, só quando positivo) e a barra de progresso com o percentual
(trilho escuro, borda branca, verde a partir de 100%); sem guardado, só a
barra. No mês futuro a barra é a do previsto, sem a frase.
As caixas do saldo final cabem até −R$ 999.999,99 (mesmo dia, pedido
dele), SEMPRE lado a lado ("gostei do lado a lado"; uma versão em que
desciam uma embaixo da outra foi trocada): a letra vai até 22px e encolhe
pela largura da caixa (`cqi`) e pelo tamanho do texto. Medido em 375px.

**"Plano do mês" na Início** (23/10/2026, pedido do Guilherme), no lugar
da lista "Passou do plano" (as três categorias mais estouradas), no
computador e no celular, só no mês corrente e com plano. Cartão
AZUL-ESCURO como o "Resumo do mês": "Passou do plano" (soma do que os
GRUPOS de despesa passaram, `#fecaca`) × "Abaixo do plano" (soma do que
falta para os outros grupos chegarem no plano, `#86efac`), a frase "No
total, você está economizando R$ X" / "gastou R$ X a mais do que o plano",
e dois acordeões fechados ("Grupos que passaram · N", "Grupos abaixo do
plano · N", um aberto por vez). O detalhe é o Radar ("Ver o detalhe no
Radar ›"). Regras em [`balancoDoPlano.ts`](src/utils/balancoDoPlano.ts),
sobre as linhas de `totaisDoMes` e a régua do cabeçalho do grupo: só linha
com plano; fixa paga até o previsto não sobra (os centavos não são
economia); fixa não paga não entra no "abaixo" (ela vence, não sobra), só
o excesso de fixa paga acima. Grupo vai para um lado só, pelo saldo dele.

**"Confira o saldo dos bancos" na Início** (18/10/2026, pedidos do
Guilherme), no computador e no celular, só no mês corrente, LOGO ABAIXO DO
SALDO (primeiro cartão). Uma linha por conta de banco, com o NOME DO BANCO
(o apelido só desempata dois do mesmo banco). Não conferida HOJE
(`saldoBancoData`): o saldo no app e "Confere" / "Está diferente".
Conferida: o resultado fica à vista, "✓ confere" ou "No banco X · no app Y"
com "faltam/sobram R$ Z" e "Ver Lançamentos". O "no app" é o saldo SEM o
informado do mês (o "Sistema" da caixa de Lançamentos). Grava no MESMO campo
da caixa de saldo de Lançamentos: "Confere" só a data; outro valor,
`saldoBanco` + data. Daí vale a regra de sempre: o Radar usa o informado
até o fim do mês. Regras em [`conferirSaldos.ts`](src/utils/conferirSaldos.ts),
cartão `ConferirSaldosCard`.
Com isso, Lançamentos deixou de abrir a caixa de saldo sozinha ao entrar
no banco e no dinheiro (mesmo dia, pedido dele); ela abre pelo toque. O
cartão virou "Confira seus saldos" e ganhou a CARTEIRA (`CARTEIRA`, quando
a pessoa usa dinheiro: saldo inicial, lançamento ou categoria em espécie),
pelo `saldoFinalDinheiro`; o informado da carteira não vence o calculado,
então a diferença fica à vista o mês inteiro. `prova76` (17).
Saldo ZERO ou NEGATIVO vale (mesmo dia, pedido dele: conta zerada, cheque
especial; a carteira não fica negativa). Antes só valia positivo. Meses
antigos podem ter "R$ 0,00" gravado com o sentido de nada, então zero ou
negativo só vale com a marca `saldoBancoInformado`, que a caixa de
Lançamentos e o cartão gravam agora; positivo vale como sempre. Uma regra
só, `saldoInformado` em [`saldoInformado.ts`](src/utils/saldoInformado.ts),
para Radar, Lançamentos e o cartão; a carteira aceita qualquer valor gravado
(`saldoInformadoDaCarteira`: o informado dela não move número). A caixa de
Lançamentos mostra o que a regra lê, não o texto cru. `prova82` (8).
**A conferência só é pedida nos dias de movimento** (19/10/2026, decisão
do Guilherme sobre a análise da chegada v3, C6: "opção B"; antes era todo
dia, e o cartão virava ruído). Uma conta pede "Confere / Está diferente"
quando nunca foi conferida ou quando, desde a última conferência, passou um
dia em que o dinheiro se mexe sozinho nela: fixa automática (salário,
débito automático, `ehAutomatica`, com valor no plano) ou vencimento de
fatura que ela paga (`diasDeMovimento`, `pedeConferencia`). O saldo do
cadastro (`saldoInicialDesde`) vale como conferência. E, pedido dele no
mesmo dia, a partir de 7 dias sem conferir (`DIAS_PARA_AVISAR`) a linha
avisa "Faz N dias que este saldo não é conferido. Isso pode deixar a
previsão diferente do banco." e oferece conferir. `prova88` (18).
**"Confere" apaga o saldo digitado antes** (20/10/2026, relatado pelo
Guilherme): o informado é uma foto do dia. Com 580,76 digitado num dia e o
débito automático confirmado no outro, o app foi a 1,53, ele tocou "Confere"
e o "No banco" ficou em 580,76 ("sobram 579,23"), com o Radar somando o
valor velho no saldo atual. Hoje `marcarConferido` grava a data e limpa
`saldoBanco`; pedindo conferência, a linha mostra só o "No app"; e a linha
com diferença ganhou "Já confere". `prova92` (6).
**"Confere" se desfaz** (05/11/2026, relatado pelo Guilherme: tocou por
engano). No dia da conferência, tocar no "✓ confere" mostra "Tocou por
engano? Desfazer" (computador e celular, o mesmo cartão). `marcarConferido`
guarda em `conferenciaAnterior` a data e o saldo informado de antes, e
`desfazerConferencia` os devolve; conferência gravada antes disso só perde a
data do mês e a conta volta a pedir conferência. `prova111` (5).
**Conferido na Início aparece em Lançamentos** (27/10/2026, relatado pelo
Guilherme: "✓ confere" na Início e "Informar saldo ✎" em Lançamentos >
Banco). Sem informado e com `saldoBancoData` no mês, o cartão "No [banco]" /
"Em dinheiro" (celular) e "Saldo no banco" (computador) mostram o saldo do
Compass com "✓ conferido hoje" / "✓ conferido em 25/10" e o ✎ para alterar.
No mês corrente vale até a conta pedir conferência de novo (`pedeConferencia`).
**A bolinha de conferido no banco foi DESFEITA** (20/11/2026, Guilherme:
"vamos voltar como era"). Por um dia (19/11) cada linha de banco teve a
bolinha de conferido, o card somava o conferido ("falta conferir R$ X") e o
lançamento futuro só entrava no saldo no dia. Voltou a regra de antes: bolinha
só na fixa (paga), lançamento manual entra no saldo ao ser lançado, e o card é
Manual (digitado) ou Conferido (o "Confere" da Início). Não refazer sem pedido.

**Sem plano, o Radar não julga: só mostra o realizado** (19/10/2026,
decisão do Guilherme sobre a análise da chegada v3, C2: "ele não deve julgar
porque não tem plano, somente mostrar o total realizado"). Linha sem plano no
mês diz "gastou R$ X" / "recebeu R$ X" com "sem plano neste mês", em
`RADAR_COR_NEUTRA` (`#334155`) e barra vazia, no computador e no celular.
Grupo e cartões do topo julgam só as linhas COM plano (`totaisJulgados` em
`radarCores.ts`); o gasto sem plano aparece ao lado ("· R$ Z sem plano"), e
grupo sem plano nenhum fica neutro. `categoriasEstouradas` (Início, Bússola,
avisos, Norte) e o pedido de motivo não incluem mais linha sem plano, e
`gruposQuePassaram` soma só as planejadas. Nenhum número mudou (envelope,
ritmo, saldo previsto). No fim do mês, o "fechou" da Início
(`mesQueFechou`) já oferece o gasto como plano do mês seguinte. `prova84` (17).

**O Radar do computador é um CARDÁPIO de grupos** (12/10/2026, pedido do
Guilherme: "está frio, não chama atenção, os números não convencem"; ele
escolheu o cardápio entre três modelos — cardápio, colunas por situação e
envelopes). O azul do `PageHeader` (que ganhou `children`) traz a resposta em
40px — "Ainda dá para gastar R$ X", o `sobra` de `ritmoDoMes`, o mesmo da
frase — e, ao lado, os quatro números de antes em miniatura, que abrem o
detalhe por conta. Os quatro ficam AO LADO da frase (embaixo
perde espaço, pedido dele em 13/10/2026) e nunca cortam o valor: acima de
R$ 99.999,99 a letra cai de 17 para 15px. Medido: cabe R$ 1.999.999,99 de
1280px de janela para cima; só abaixo de ~1180px a fileira desce. Mês fechado, ou corrente que passou, mostra o saldo no
lugar da sobra. Cada grupo é um cartão branco (`EvolucaoGrupo`): ícone em
círculo, `destaqueDoGrupo` em 20px (era 24; reduzido em 13/10/2026 a pedido dele), barra e "gastou X de Y"; aberto, ocupa a
linha e lista as categorias (`EvolucaoLinha`, sem mudança). Grade com
`row dense`. Cores pela `RADAR_COR_CLARO`. Saiu a barra de 200px alinhada
entre os grupos — o "gráfico de barras" empilhado e o cinza dos cabeçalhos
descritos abaixo são histórico no computador. A página inteira rola; a barra
do saldo final previsto segue presa no pé. Nenhum número novo; o celular
(`AcMobileView`) não mudou.

**No Radar, cada grupo é uma CAIXA, e as categorias abertas ficam numa caixa
recuada dentro dela** (13/10/2026, pedido do Guilherme: aberto, "parece ser
tudo grupo"). No celular, os grupos deixaram de ser linhas de um cartão único
de Despesas/Receitas: cada um é um cartão próprio, como o dia em Lançamentos;
o título da seção e o Total ficam fora. Aberto (computador e celular), o
cartão ganha borda `#93c5fd` e as categorias vão para uma faixa `#eaf1fd`
com "N categorias" (`#1e3a8a`, 9,6) e uma caixa branca de cantos 14; no
celular o ícone da categoria cai de 44 para 36 px e o nome de 15 para 14.
No mesmo dia, pedido dele: o "resta" do grupo no celular foi a 19px, NA
LINHA do nome (no computador são 20 — "sem exagero"; uma versão com linha
própria foi recusada no mesmo dia), e o da categoria foi a 16px.
Nenhum número mudou.

**No Radar abre UM grupo por vez, e o cartão não sai do lugar** (21/10/2026,
pedido do Guilherme: aberto, o cartão descia para a linha de baixo e a grade
`row dense` embaralhava a ordem). No computador o cartão aberto fica do
mesmo tamanho, AZUL-ESCURO (`#0f2878 → #1e40af`, `RADAR_COR_AZUL`, rótulo
75%, barra no trilho escuro com borda branca, ícone em círculo branco), e as
categorias entram numa faixa de largura inteira logo depois da LINHA dele
(`CategoriasDoGrupo`; as colunas são medidas no RadarFinanceiro com a conta
do `auto-fill`). Abrir outro fecha o anterior. No celular, o mesmo: um
grupo por vez, cabeçalho aberto azul, e a tela rola até o clicado. As
notas acima sobre "aberto, ocupa a linha" e a borda `#93c5fd` são histórico.

**No Radar, LARANJA no lugar do vermelho, em TESTE** (23/10/2026, pedido do
Guilherme: "se ficar bom mudamos nas outras telas"). As barras do topo viraram
**Receitas** (verde `#86efac`) e **Despesas** (laranja `#fdba74`), pelo TIPO,
como no Resumo do mês da Início; no celular eram "Recebido" e "Gasto" (em
amarelo). Grupos e categorias: a BARRA é uma só em todo o Radar, preenchimento
claro (`RADAR_BARRA`: `#4ade80` / `#bbf7d0` / `#fdba74`) sobre trilho
azul-escuro, inclusive no cartão branco (`RADAR_TRILHO_ESCURO`, `#1e3a8a`); o
NÚMERO no branco usa `#c2410c` (5,2), porque o laranja claro dá 1,7. As
constantes `RADAR_COR_*` seguem com o vermelho: outras telas as leem. Rosa e
roxo foram mostrados e recusados no mesmo dia.

**O LARANJA substituiu o rosa em TODAS as telas** (24/10/2026, Guilherme:
"pode usar o laranja ao invés do rosa em todas as telas, em barras e
números"). Todo `#fecaca` (e o `#fca5a5` do saldo forte de Lançamentos) que
pintava número ou barra de despesa/negativo sobre azul virou `#fdba74`:
Início (Resumo do mês, Plano do mês, saldos), Bússola, Lançar, Lançamentos
(topo, caixa de saldo, fatura), Radar, Planejamento (pé azul, topo do ano,
revisão anual) e Simulador. Medido: 5,2 no `#1e40af`, 6,1 no `#1e3a8a`,
4,93 no rodapé vermelho `#991b1b`; nas caixas translúcidas do Resumo do mês
dá 3,8, que passa porque o número tem 22px em negrito (texto grande).
Ficaram de fora as BORDAS rosadas das caixas de erro (Login, Cadastro,
Configurações) e os vermelhos (`#f87171`, `#b91c1c`): não eram o rosa.
Os números das notas abaixo e acima que citam `#fecaca` são histórico.

**Um laranja só, `#c2410c`, em todas as telas** (24/10/2026, Guilherme:
"quero usar para tudo o #c2410c", depois de ver a prévia lado a lado com o
`#fdba74`). Barra e número de despesa/negativo, no branco e no azul. É
EXCEÇÃO À REGRA DE CONTRASTE decidida por ele, avisado do número: no
`#1e40af` dá 1,7:1. Não "consertar" sem falar com ele. No fundo VERMELHO
(`#7f1d1d → #991b1b`, saldo final previsto negativo no Radar, Lançamentos
e na memória de cálculo) o número fica BRANCO, porque ali o laranja some.
As notas que citam `#fdba74` (abaixo e acima) são histórico.
No mesmo dia, pedido dele: no Radar o cartão FECHADO do grupo tem borda de
2px verde (`#15803d`, dentro do plano) ou laranja (`#c2410c`, passou), no
computador e no celular; sem plano, sem borda; aberto segue azul.
Os quatro cards do topo do Radar ficaram BRANCOS por algumas horas no mesmo
dia (escolha dele num card) e voltaram ao azul translúcido (Guilherme: "em
todo o sistema estamos trabalhando com o card azul, o branco não ficou
legal"). Contorno branco nos números e etiqueta branca também foram
mostrados e preteridos. Não repetir.

**Número no cartão AZUL é BRANCO; verde e laranja ficam no BRANCO e nas
barras** (24/10/2026, Guilherme: "acho que vamos usar o número branco nos
card azul, e onde for branco usamos o verde e laranja"). Revê o "um laranja
só" acima no azul: o `#c2410c` dava 1,7 ali. Em todas as telas, todo valor
sobre azul (Início, Bússola, Radar, Lançamentos, fatura, Planejamento,
Simulador, memória de cálculo, rodapés) é branco, positivo ou negativo, e o
sinal "−" diz o que sai; texto que era laranja no azul ("não cabe",
"faltam R$ X", "falta lançar") também é branco. No azul a cor de status
mora SÓ na barra (`RADAR_BARRA`, Receitas `#86efac` / Despesas `#c2410c`) e
em palavras verdes curtas ("✓ igual ao Compass", "cabe"). No cartão branco,
número e barra seguem `#15803d` / `#c2410c`. Token: `NUMERO_NO_AZUL` em
`radarCores.ts`; `RADAR_TEXTO_AZUL` é branco nas três faixas.

**No Radar, UM verde só** (24/10/2026, Guilherme: "parece que tem verdes e
laranjas diferentes"; escolheu no card "um verde só + número mais vivo").
O verde clarinho do "no limite" (`#bbf7d0`) saiu: barra dentro do plano é
`#4ade80`, passou é `#fdba74`. No cartão branco o número é `#15803d` (5,0)
e `#c2410c` (5,2); no azul, a cor da barra. Os cortes das faixas seguem.
No mesmo dia (Guilherme: "a barra laranja pode ser o mesmo laranja do
número"), no BRANCO a barra tem a cor do número (`RADAR_BARRA_CLARO`):
`#c2410c` no trilho azul-escuro daria 2,0, então ali o trilho é claro
(`#e2e8f0`, borda `#64748b`): verde 4,1, laranja 4,2. O verde foi junto,
porque o `#4ade80` no trilho claro some. No azul nada mudou.

**O topo do Radar são TRÊS saldos e a economia do plano** (21/11/2026,
Guilherme: "falta o saldo previsto com base no planejado e o saldo atual com
base no realizado"; "o que o usuário realmente precisa saber?"). Computador e
celular: Saldo inicial, Saldo final planejado (o "termina com" do
Planejamento, `previstoDoAno`: abertura + receitas − despesas planejadas;
sem plano, "Sem plano neste mês") e Saldo realizado (hoje; mês fechado diz
quanto ficou acima/abaixo do planejado), e a frase do "Plano do mês" da
Início (`balancoDoPlano`): "No total, você está economizando R$ X no plano".
"Ver detalhes" (ou tocar num saldo) abre receitas e despesas, o "Mês termina
com" com o "ver cálculo" e o saldo por conta. A barra do saldo final previsto
no pé da tela SAIU. Planejado é fixo, realizado é hoje, "Mês termina com" é a
visão de futuro. No mesmo dia: o card do grupo tem o anel À DIREITA e o nome
à esquerda, e embaixo uma tabelinha Planejado · Gastou (Recebeu) por Fixas e
Variáveis (`PartesDoGrupo`); uma coluna Disponível repetia o número grande e
saiu. "resta R$ X" virou "disponível R$ X" e "usou tudo" virou "no limite do
plano" (`destaqueRadar`). As notas sobre a barra do pé e o topo em uma linha
são histórico.

**No Radar, a fixa não paga conta como GASTA desde o dia 1** (21/11/2026,
relatado pelo Guilherme: a frase dizia "gastei R$ 388 a mais do plano" e o
Total "disponível R$ 456"; "se a pessoa pegar o plano menos realizado não
chega no 388"). Uma conta só, refeita com os números da tela: **Planejado −
Gastou = Disponível ou Passou**, com a fixa ainda não paga no Gastou pelo
valor planejado e a paga pelo valor real (`comGastoDaFixa` em `radarCores.ts`,
lida por `destaqueDoGrupo` e `partesDoGrupo`; `balancoDoPlano` usa a mesma
régua, então a frase do topo e o "Plano do mês" da Início concordam). O Total
das despesas (`TotalDasDespesas`, computador e celular) é Planejado · Gastou ·
Disponível/Passou, com a nota de que as fixas não pagas já contam. Revê o
"fixa paga até o previsto não sobra" do balanço: a fixa paga abaixo do plano
agora aparece como disponível. Uma versão com duas linhas e "a pagar" foi
mostrada e trocada no mesmo dia. `prova125` (12).

**No CARD do grupo, o realizado é só o que saiu** (28/11/2026, Guilherme:
"as fixas não realizadas já estão entrando como gastou, parece que já está
pago"). Revê o parágrafo acima SÓ no card: ele mostra o total Planejado ·
Realizado (`TabelaPlano`) e a diferença, "a pagar R$ X" na despesa e "a
receber R$ X" na receita; 100% é "✓ pago" e acima, "passou R$ X"; o anel
segue o realizado. A tabela Fixas/Variáveis do card fechado (`PartesDoGrupo`)
saiu. Aberto, cada categoria mostra Planejado · Realizado · A pagar (fixa, ou
"✓ pago") ou Disponível (variável, ou "Passou"), `terceiraColuna`. A frase
do topo e o "Plano do mês" da Início seguem a régua acima. `prova126` (18).
No mesmo dia (Guilherme: Finanças com 60 de 60 pagos e R$ 40,31 sem plano
dizia "✓ pago"; "em todos os grupos"): o gasto SEM PLANO entra no Realizado
do grupo e no anel, em todo grupo com plano; o "+ R$ X sem plano" embaixo
saiu. Finanças fica "passou R$ 40,31". `prova126` (22).
Ainda no mesmo dia (Guilherme: a frase dizia R$ 385,65 e as barras R$ 502;
"Sim" para unificar): a frase do topo do Radar e o "Plano do mês" da Início
(`balancoDoPlano`) passaram à MESMA régua das barras e do card, Realizado −
Planejado de todas as linhas: o gasto sem plano soma no grupo dele e a fixa
não paga não conta. A régua de 21/11 acima é histórico. Consequência aceita:
no meio do mês a fixa ainda não paga aparece como "abaixo do plano" até sair.
`prova125` (11).
**A fixa "Não vai ocorrer" sai do PLANEJADO do mês** (mesmo dia, escolha do
Guilherme no card: o card do grupo já a tirava e o topo seguia contando, R$
169,00 de diferença em novembro). Sem nada lançado nela, `totaisDoMes({
naoOcorre })` zera o plano da linha: topo, barras, frase do Radar, "Plano do
mês" e "Resumo do mês" da Início; o saldo final planejado do Radar soma o que
saiu de volta. O Planejamento segue com o plano ("o plano segue"), então em
mês com fixa marcada o "termina com" de lá fica diferente do Radar por esse
valor. `idsQueNaoOcorrem` em `fixasDoMes.ts`; `prova138` (11).
**A fixa programada no cartão só é Realizado depois de CONFERIDA** (mesmo
dia, Guilherme: "realizado é somente o que já foi pago, lançado e
confirmado"; escolheu no card "só a fixa programada"). A fixa que o app lança
sozinho na fatura (`fixaId`) e ainda sem a bolinha fica em `programado` no
`CatReal`, fora do `total`: Radar, Início e alertas não a contam. A previsão
a soma de volta na fixa de cartão (`plano − total − programado`), porque ela
já está na fatura. A compra lançada pela pessoa conta sem bolinha, como antes.
`prova113` (17).
**No card do grupo, o que falta e o que passou NÃO se compensam** (mesmo
dia, Guilherme: a Renda dizia "a receber R$ 903,99" com R$ 955,42 do 13º por
cair e R$ 51,43 recebidos a mais em outras linhas; prévia aprovada). Linha a
linha: "a receber/a pagar" soma só o que falta, "a mais/passou" só o que
passou (o gasto sem plano junto); fixa paga abaixo do plano não deixa a
pagar. O número grande segue o lado do grupo inteiro (o do anel e da borda) e
o outro lado vai embaixo, em 14px (verde "a mais", vermelho "passou"),
computador e celular. `destaqueDoGrupo().extra`; `prova126` (25).
**Na DESPESA, o card do grupo diz só "Saldo do plano" ou "Passou do plano"**
(mesmo dia, Guilherme: "Não inventa. Só 'Saldo do plano R$ X' = realizado
menor que planejado; 'Passou do plano R$ X' = realizado maior"). Uma conta
só, no total do grupo (Planejado − Realizado), nada embaixo; igual é "✓ pago".
Revê o parágrafo acima só na despesa: fixa paga abaixo do plano entra no
saldo (199 pago com 190 = "Saldo do plano R$ 9,00"). Na receita fica "a
receber" linha a linha, e o "a mais" não aparece. Categoria aberta não mudou
(A pagar / Disponível). `prova126` (26).
No card, a frase fica numa linha e o VALOR embaixo, maior (mesmo dia, pedido
dele: no celular "Passou do plano R$ 231,79" corria embaixo do anel),
computador e celular; `partesDoDestaque` em `radarCores.ts` separa no "R$".
No card FECHADO, dentro do plano é VERDE `#15803d` (frase, valor e anel), o
mesmo padrão da categoria (29/11/2026, aprovado por ele); passou segue
vermelho com "!". A borda continua fina e escura. Era o azul `#1d4ed8`.

**No Radar, o grupo aberto separa FIXAS e VARIÁVEIS** (31/10/2026, pedido
do Guilherme), no computador e no celular: "Fixas · N" e "Variáveis · N",
cada parte na sua caixa branca, na ordem de sempre. Fixa pelo cadastro
(`fixasEVariaveis` em `evolucaoCalcs.ts`); sem cadastro, variável. `prova107`.
E a compra no cartão mostra a DATA DA COMPRA, a mesma da fatura (`prova106`).

**No Radar, o card FECHADO do grupo também separa FIXAS e VARIÁVEIS**
(02/11/2026, pedido do Guilherme: "usou: as duas estão somadas"; escolheu a
versão só com números, sem barrinha). O "gastou X de Y" somado saiu; embaixo
do anel ficam duas colunas, "Fixas" e "Variáveis", com o gasto e "de R$ Y"
(fixa toda paga: "✓ R$ X · pago de", verde `#15803d`; parte que passou:
vermelho `#b91c1c` e "passou R$ Z"; sem plano: "sem plano"). Anel e
"resta/passou" seguem sendo do grupo inteiro. Mesmo componente no
computador e no celular (`PartesDoGrupo`), régua de `destaqueDoGrupo`
dividida por `partesDoGrupo` em `radarCores.ts`. `prova110` (12).

**Sem plano e sem movimento, o Radar diz "Sem lançamentos"** (24/10/2026,
pedido do Guilherme; foi "nada gasto" / "nada recebido" por algumas horas),
no grupo e na categoria, no computador e no celular, com "sem plano neste
mês" embaixo. Antes era um travessão. Cor neutra e barra vazia, como antes
(`destaqueRadar`, `SEM_MOVIMENTO`).
Em 05/11/2026 (pedido dele) virou **"Sem planejamento"**, e a DESPESA sem
plano com gasto diz **"Passou do plano"** (com "gastou R$ X · sem plano
neste mês" embaixo; cor neutra, sem julgar na barra). Receita sem plano
segue "recebeu R$ X".

**O Planejamento do computador segue o modelo do Radar** (12/10/2026, pedido
do Guilherme; dos três modelos ele quis dois juntos, "ano inteiro" e
"gráfico"). O azul do `PageHeader` traz a resposta do ano em 40px — "Se o
plano se cumprir, 2026 termina com R$ X" — e a faixa anual de antes em
miniatura ao lado (`PlanResumoAnual`, mesma `janelaQueFecha`; a frase de
apoio é receitas − despesas dessa janela). Embaixo das ferramentas,
`PlanAnoVisao`: um gráfico de colunas "Com quanto cada mês termina" e os doze
meses em cartões brancos, sem setas. Mês FECHADO mostra o fechamento real
("fechou com", `saldoFinalReal`) e "▲/▼ R$ X acima/abaixo" do saldo final
previsto; os outros, "termina com" o previsto e a sobra planejada. Clicar
numa coluna ou num cartão abre o `PlanModalMeses` de sempre. Cores no
branco, gráfico ≥ 3:1: fechado `#64748b`, previsto `#3b82f6`, atual
`#1e3a8a`, negativo `#b91c1c`. `PlanCardMes` e `PlanFaixaMeses` saíram — as
notas abaixo sobre a faixa de quatro meses com setas e o "Fechou em" do
cartão são histórico. Nenhum número novo; o celular (`PlanMobile`) não mudou.

**O topo do Planejamento é uma bússola: três respostas** (13/10/2026, pedido
do Guilherme: "se o Compass One é uma bússola e o plano é o caminho para
alcançar suas metas, o que vale mostrar?"). Computador (`PageHeader`) e
celular (`compacto`), em `PlanResumoAnual`, com os dados de
[`anoDoPlano.ts`](src/components/planejamento/anoDoPlano.ts):

1. **Para onde vou**: o saldo previsto em 31/12, em 40px (o de antes).
2. **Estou no rumo da meta**: "Meta de economia 2026" = soma das metas dos
   meses (`objetivos`), contra o RUMO do ano, "Até dezembro você deve guardar
   R$ X · faltam R$ Y". O rumo é o que os meses fechados guardaram de verdade
   + o que o plano guarda nos que faltam — e não o plano dos doze meses, que
   contaria de novo meses que já passaram.
3. **Quanto já percorri**: "Já guardou · jan–set", o real dos meses fechados.
   Some em ano futuro e em janeiro.

"Guardou de verdade" = fechamento real − saldo real com que o mês abriu
(`saldoFinalReal` − `saldoInicialReal`), ao lado do plano, nunca nas
categorias. Saíram do topo os totais de receitas e despesas da janela
("out–dez"); a regra de `janelaQueFecha` abaixo segue valendo onde ela é lida.
No celular (mesmo dia, pedido dele: "no web até que fica bom mas no celular
não"), as duas caixas viram UMA, com uma linha por resposta: rótulo à
esquerda, valor à direita e a frase embaixo, quebrada no " · ". Lado a lado
a frase da meta ocupava quatro linhas. Mesma informação; só a arrumação.
**"Já guardou" (item 3) SAIU no mesmo dia** (Guilherme: "como estamos na
tela de planejamento, como pode afirmar isso? faz mais sentido algo do tipo
no radar financeiro"). O real dos meses fechados não é assunto do
Planejamento; o topo ficou com o saldo de 31/12 e a meta do ano.
`resumoDoAno().jaGuardou` continua calculado; nenhuma tela o lê.

**O rumo da meta conta só os meses QUE TÊM META** (mesmo dia, pedido do
Guilherme: a meta de 8.000 era de set–dez, 2.000 por mês, e o topo dizia
"deve guardar R$ 10.948,05" somando o ano inteiro). `contaNaMeta` em
`anoDoPlano.ts`: o rumo soma o real dos meses fechados e o plano dos abertos
só onde `meta > 0`, no topo e no gráfico "Rumo da meta" (que fica no zero
nos meses sem meta). Sem meta nenhuma no ano, o gráfico acumula o ano inteiro.

**O gráfico do ano são TRÊS, escolhidos por botões** (13/10/2026, pedido do
Guilherme: colunas e linha de saldo juntas "não ficou legal"). Um componente
só, `GraficoAnoPlano`, no computador e no celular (que rola para o lado), com
o botão escolhido guardado no aparelho:

1. **Saldo** — com quanto cada mês termina (fechamento real nos fechados,
   saldo final previsto nos outros), o gráfico de antes.
2. **Quanto guarda** — quanto cada mês guarda (real nos fechados, plano nos
   outros) com um traço verde tracejado na meta daquele mês (`#15803d`).
3. **Rumo da meta** (a terceira, sugestão do Claude) — o que vai sendo
   guardado ACUMULADO no ano (`#1e3a8a`, ponto cheio = real, vazado = plano)
   contra a meta acumulada (tracejada verde), na mesma escala, com "Até
   dezembro: R$ X guardados · meta R$ Y · faltam R$ Z" em cima.

A linha de saldo por cima das colunas, da primeira versão, saiu.

**O cartão do mês tem borda (`#c3ccd8`, o atual `#3b82f6`) e SÓ o aviso da
meta; o número mora dentro do mês** (mesmo dia, pedido dele: "no card
deveria vir só um aviso, e dentro do plano estas informações, porque é ali
que muda os dados e adequa o plano"). `MetaNoCartao` é uma pílula, por
`situacaoDaMeta` em `anoDoPlano.ts`: mês aberto compara o que o PLANO guarda
com a meta ("Dentro da meta" / "Abaixo da meta"); mês fechado, o que guardou
de verdade ("Guardou a meta" / "Ficou abaixo da meta"). Verde `#14532d` em
`#f0fdf4`, vermelho `#b91c1c` em `#fef2f2`. Sem meta, nada. Dentro do mês
(`PlanModalMeses` e mês aberto do celular), em cima fica SÓ "Quanto quero
guardar", e o pé azul ganhou a linha "Falta para a meta" embaixo do
Resultado (`metaContraPlano`: meta − Resultado; "✓ dentro" em `#86efac`,
valor em `#fecaca`, "—" em mês fechado ou sem meta), que muda enquanto se
edita. Uma versão com "O plano guarda" e "Para a meta" em cima, junto da
meta, foi trocada no mesmo dia: repetia o Resultado do pé.

**A meta se define no próprio mês, e o botão "Meta de economia" saiu da
barra** (mesmo dia, pedido dele). É a linha "Quanto quero guardar" no topo do
`PlanModalMeses` e do mês aberto do celular (`CampoMeta`, a célula de sempre).
Mês fechado não muda: a meta dele é a régua com que foi medido. A barra de
ferramentas ficou com Reajuste % e Copiar ano. O `PlanModalMeta` saiu.
Ao digitar uma meta nova, o mês grava na hora e uma janela PERGUNTA se a
mesma meta vale do mês seguinte até dezembro (pedido dele no mesmo dia:
"perguntar se deseja copiar"), listando os meses que já têm outra meta e
seriam trocados: "Só [mês]" ou "Copiar até dezembro". Sem pergunta quando os
meses seguintes já têm essa meta, ou quando a meta é zero.

**"Revisão anual": o mesmo mês de dois anos, para montar o plano do ano
seguinte** (15/10/2026, pedido do Guilherme: "janeiro 2026 realizado,
janeiro 2027 planejado e os parcelados"). Botão na barra de ferramentas do
Planejamento (computador e celular, a mesma janela `PlanRevisaoAnual`);
aberto no ano corrente, a tela vai para o ano seguinte, porque a revisão
edita o ano novo pela lista da tela (mesmo `ri`). Por grupo e categoria:
realizado do mês no ano base (o do Radar, com "plano R$ X" embaixo), já
lançado no ano novo (parcelas), o plano do ano novo editável (grava SÓ aquele
mês, sem a repetição até dezembro) e "Usar R$ X", a sugestão do "mês a mês"
(`sugestaoDoMes` / `itensDaSugestao`: realizado sem parcelas + parcelas do
ano novo, em itens). Mês base em andamento ou futuro não sugere pela metade.
"Preencher N vazias" grava as linhas sem plano numa gravação só
(`editarCelulas`). Realizado sem linha vira "Outras", e o pé fecha com o
Radar. Regras em [`revisaoAnual.ts`](src/components/planejamento/revisaoAnual.ts);
`prova73` (38 invariantes).
Em 17/10/2026, pedido dele: a janela tem o cabeçalho azul (`PageHeader`) e o
`SeletorMesAno` das outras telas, preso no ano novo; a base se escolhe em
"Comparar com" (guardado no aparelho): **Realizado do mês** (o mesmo mês do
ano base), **Média anual** (média dos meses FECHADOS do ano base, desde o
primeiro registro, zeros contados) ou **Mês anterior** (o mês antes do revisado: jan/2027 → dez/2026, set/2027 → ago/2027; sem ter fechado, só o plano dele e sem sugestão);
a sugestão é a mesma regra sobre a base escolhida. A coluna "Já lançado" saiu:
o lançado vai embaixo do plano ("já gastou" / "já recebeu"), como no
Planejamento. A coluna da base segue o mesmo padrão: o PLANO do ano
base em cima e o realizado embaixo, no passado ("gastou R$ X" / "recebeu";
na média, "gastou em média"; só o mês em andamento diz "já gastou"), linha e
grupo; o pé azul continua com o realizado ("jan/2026 real"). As etiquetas da
base dizem o mês: "Realizado jan/2026", "Média 2026", "Mês anterior ·
set/2026".

**O assistente de planejamento tem dois nomes, de propósito.** A rota é uma só
(`/wizard-planejamento`), mas ela se chama **"Começar meu plano"** no fim do
Onboarding e **"Planejamento do Zero"** no menu. Na primeira vez não há nada
para refazer, e "do zero" ali soaria estranho; no menu, o nome precisa avisar
que a ação sobrescreve o ano. Não unificar.

**"Planejamento do Zero" saiu do menu** (19/10/2026, Guilherme: "esta
opção poderia se colocar dentro do planejamento para zerar o mês selecionado
ou o ano"). Na barra de ferramentas do Planejamento (computador e celular, a
mesma `PlanBarraFerramentas`) há **"Zerar"**: "Só o mês" (escolhido numa
lista) ou "O ano inteiro", com um segundo toque para confirmar. Zera valor e
itens de toda receita e despesa (os do Simulador também); meta de economia e
lançamentos não mudam. Mês fechado não muda, a regra do Copiar ano: ano
corrente zera do mês de hoje em diante, ano passado não zera. Regras em
[`zerarPlano.ts`](src/components/planejamento/zerarPlano.ts); `prova91`
(11). A rota do assistente continua: "Montar meu plano inicial" (Tudo
pronto) e "Refazer planejamento" (Preferências). O parágrafo acima sobre os
dois nomes é histórico.

Vale lembrar a divisão: o **Onboarding não cria plano** — ele cadastra contas,
cartões e categorias, e no fim manda para o wizard. O **wizard** preenche os
valores, mas replica o mesmo valor em todos os meses. Ajuste mês a mês só na
Grade — no modal que abre ao clicar num mês — e, para os próximos meses, pelo
Radar.

**O Radar é acompanhamento em tempo real: só realizado.** O saldo inicial é o
saldo real com que o mês abriu, entradas e saídas são as que aconteceram, o
saldo atual é o que está no banco hoje — e o mês seguinte abre exatamente com
ele. Nenhuma projeção entra ali, nem fixa em aberto, nem fatura, nem variável
planejada. Decidido em 07/09/2026.

Antes disso o Radar projetava, e a consequência era esta: setembro fechava com
621,04 e outubro abria com 1,04. Os dois números estavam certos e respondiam
perguntas diferentes, mas a tela não é o lugar dessa pergunta. **A visão de
previsão é assunto do Planejamento.**

O maquinário de projeção vive em [`saldoConta.ts`](src/utils/saldoConta.ts):
`saldoContaNoFim`, `projecaoDaConta`, `projecaoDoMes`.

**O saldo final previsto do Radar mora numa barra no pé da tela, e abre a
memória de cálculo — a mesma de Lançamentos, consolidada.** Decidido pelo
Guilherme em 26/09/2026. Isso não reabre a regra acima: os cartões do topo
continuam sendo só o que aconteceu, e o previsto só aparece quando pedido.

Antes o previsto ficava no cartão "Saldo atual", como subtítulo e com uma barra
de percentual contra ele — um número sem explicação. Saiu de lá, e a barra de
percentual saiu junto: ela media o saldo de hoje contra o previsto, e sem o
previsto no cartão não havia o que medir.

A memória é **o mesmo componente** de Lançamentos (`MemoriaSaldo`, exportado de
`NleExtrato.tsx`), alimentado por `memoriaDoRadar` em
[`saldoConta.ts`](src/utils/saldoConta.ts). Ajuste feito numa tela vale na
outra. A função não faz conta própria: o realizado sai de `detalharMes` e o
previsto de `detalharPrevisto`, e as duas já fecham por construção. O
`fechamento` é o mesmo número que `saldoTotalNoFim` devolve — a `prova28` exige
igualdade exata, e que as linhas somem nele.

**A linha "Ajuste da conciliação" só existe no Radar.** Aqui o saldo informado
na conciliação vence em qualquer mês, inclusive no corrente
(`saldoFinalConta`). Quem digitou 5.150 do banco onde os lançamentos explicam
5.100 tem saldo atual de 5.150, e sem a linha a memória fecharia 50 abaixo do
total logo acima dela. Em Lançamentos a conciliação do mês exibido fica de fora
de propósito — ela aparece na caixa de conciliação —, então lá o campo nunca é
preenchido e a linha nunca aparece.

"Receitas recebidas" e "Despesas pagas" são **movimento de dinheiro** somado
nas contas, e uma transferência entre contas próprias entra nas duas — sai de
uma, entra na outra. O líquido é zero e o total fecha, mas as duas linhas
ficam maiores pelo valor transferido. É o mesmo que Lançamentos faz por conta,
onde a transferência de saída já conta como despesa paga.

**No otimista, a barra avisa quando a variável do mês passou do planejado.**
Pedido do Guilherme em 26/09/2026. O otimista trata o plano de variáveis como
um **envelope único**: quando o total gasto passa do total planejado, ele não
reserva mais nada, e todo gasto variável novo sai inteiro do saldo final — a
previsão perdeu a folga. Em setembro isso aconteceu por 25,65 (16.689,65 gastos
de 16.664,00), e a tela não dizia: o saldo final simplesmente ficou igual ao
atual. Nos outros cenários o gasto numa categoria que ainda tem sobra não mexe
no saldo final, porque ele já contava com aquele gasto.

O número vem de `memoriaDoRadar().excessoVariavel`, que é
`estouros − sobras` do motor — a entrada de `faltaVariavelDoMes`, antes do
corte do cenário, e não uma soma paralela na tela. Por isso ele fica positivo
exatamente quando o otimista zera a variável. As sobras são somadas **por
conta**, como o reservado: o motor monta as parcelas de todas as contas a cada
chamada, e somar o mês em cada uma multiplicaria pelo número de contas.

Só o **mês corrente**, e só **no otimista**. Mês fechado não tem mais o que
gastar; mês futuro tem outro envelope, cheio — a sobra não atravessa o mês.
O excesso é um fato do mês e vale o mesmo nos três cenários, mas só no otimista
ele zera a reserva.

**O aviso de variáveis acima do plano SAIU do Radar em 12/10/2026**, pedido do
Guilherme: "não ajuda em nenhuma decisão" e "o radar já serve para dar o aviso
pela análise dos grupos e categorias". Saíram o aviso do otimista na barra do
rodapé e a frase do topo no estado "passou" (mês corrente e fechado): nesses
casos `resumoDoMes` devolve `null` e não há faixa. A frase "Ainda dá para
gastar" e "fechou com sobra" continuam. Uma versão que listava as categorias
que passaram também foi recusada no mesmo dia — não repetir.
`memoriaDoRadar().excessoVariavel` continua calculado; nenhuma tela o lê.

**Tentativa descartada, para não repetir:** um bloco "Variável do mês" dentro da
memória, com sobras, estouro usado para abater e o que ainda falta gastar.
Construído e revertido no mesmo dia a pedido do Guilherme. O que o convenceu foi
a explicação do envelope único, e um aviso curto na barra carrega essa ideia
melhor que uma conta de três linhas.

**Os grupos do Radar têm fundo azul FIXO; a cor mora na barra e nos números.**
Pedido do Guilherme em 26/09/2026. Antes o fundo inteiro do cabeçalho mudava
com o percentual (azul-claro → azul-escuro → vermelho), e a barra era um traço
de 60×5px. Agora a barra tem 20px × 200px e fica na mesma linha, DEPOIS dos
números. Números (290px) e barra têm largura FIXA à direita: as barras ficam
alinhadas em todos os grupos, e empilhados eles formam um gráfico de barras.
A barra passou por três posições no mesmo dia — linha própria, entre o nome e
os números, e depois dos números — até ficar aqui, escolha do Guilherme. Realizado e percentual são maiores e pintados com a cor da barra.
Cada grupo é um acordeão, **fechado por padrão**: recolhida, a tela vira um
painel de barras.

Verde, amarelo e vermelho, com os cortes que o app já usava: receita ≥ 100% é
verde, ≥ 80% amarelo, abaixo disso vermelho; despesa acima de 100% é vermelho,
≥ 90% amarelo, abaixo verde. **A cor segue o percentual arredondado** — o que
está escrito. Com o exato, 89,53% aparecia como "90%" em verde, e 90% de
verdade é amarelo.

Medido no extremo mais claro do fundo, `#1e40af`: o número verde é o MESMO da
barra (`#4ade80`, 5,01:1), o amarelo é `#fde047` (6,62) sobre barra `#facc15`,
e o vermelho saturado reprova como texto (3,15), então o número usa o tom claro
`#fca5a5` (4,60).

**Barra e número têm EXATAMENTE a mesma cor**, decisão do Guilherme. A barra
fica sobre trilho escuro (`#0f172a` a 40%) e tem **borda branca de 2px**
contornando a barra inteira: o trilho escuro sozinho sumia no azul, e a borda
desenha os 100% para a parte vazia se ler como vazia. Medido: preenchimento
contra o trilho 6,92 / 9,14 / 6,35; borda contra o azul 8,72.

**Tentativa descartada:** trilho branco com preenchimento escuro
(`#16a34a` / `#c28a00` / `#dc2626`), que passava no contraste mas fazia número
e barra terem tons diferentes da mesma cor. Recusado — as cores têm de ser as
mesmas. Preço aceito da versão final: nos tons claros, verde e vermelho têm
quase o mesmo brilho (1,09); para daltonismo vermelho-verde as duas barras se
parecem, e o percentual escrito ao lado desempata.

**As categorias, abertas no acordeão, seguem o MESMO modelo, um degrau
menor, e com fundo BRANCO** (pedido do Guilherme): números em 14px (os do
grupo são 16), barra de 16px de espessura com os mesmos 200px e o mesmo recuo
à direita — as barras das categorias ficam exatamente embaixo da do grupo.

No branco os tons claros somem (o amarelo dá 1,2:1), então a categoria usa os
**tons escuros da mesma cor**: `#15803d` / `#a16207` / `#b91c1c`, trilho
`#e2e8f0` e borda `#64748b`, que desenha os 100% como a borda branca faz no
azul. Dentro de cada lugar, barra e número são a mesma cor. O vermelho é
`#b91c1c` e não `#dc2626`: o `#dc2626` tem o mesmo brilho do amarelo-mostarda
(1,02). Paleta e regra das faixas moram em
[`radarCores.ts`](src/components/acompanhamento/radarCores.ts) — um `.ts`, e
não o `AcShared.tsx`, porque constantes num arquivo de componente geram aviso
de fast refresh no lint.

O "Disponível / Estourou" saiu das colunas e foi para a linha de status embaixo
do nome, porque é o número que explica os cenários.

**Conta FIXA paga até o previsto é verde, com "✓ Pago" e sem "disponível".**
Decidido pelo Guilherme em 26/09/2026. Pela regra das faixas, 99–100% é amarelo,
e o Financiamento · Civic (1.149,72 de 1.150) aparecia como alerta depois de
pago. O "disponível R$ 0,28" também sai: o saldo previsto não conta mais nada
de fixa confirmada, e o número daria a entender que ainda vão sair 0,28. **Paga
ACIMA do previsto continua vermelha**, com o estouro — Plano de Saúde, 1.123,46
de 973, é 15% a mais. "Até o previsto" usa o percentual arredondado, o que está
escrito: Consórcio 460,94 de 460 aparece "100%" e fica verde. O cadastro é
achado pelo par (nome, variante); o nome sozinho só vale quando é único.

**No Radar, um tom de cada cor por fundo: um para o azul, outro para o
branco.** O Guilherme contou três vermelhos na mesma tela — cartão Despesas
(`#f87171`), barra de grupo (`#fca5a5`), barra de categoria (`#b91c1c`). Um só
é impossível: para passar 4,5:1 como texto no azul o vermelho precisa de
brilho acima de 0,44, e no branco abaixo de 0,18. Então tudo que está no azul
— cartões, grupos, barra do rodapé — usa `RADAR_COR_AZUL`, e o que está no
branco usa `RADAR_COR_BRANCO`. O cartão Despesas com `#f87171` dava 3,15 e
reprovava; o amarelo das barrinhas (`#fbbf24`) também era um segundo amarelo,
e foi junto. A barrinha dos cartões ganhou o desenho da barra de grupo — trilho
escuro, borda branca, 8px —, porque sobre o trilho claro o vermelho do grupo
ficava em 2,95. `barCorSobreAzul`, a segunda paleta de barra sobre azul, saiu.

**A regra de cor do Radar: VERDE = dentro do plano, VERMELHO = problema.**
Decidida pelo Guilherme em 26/09/2026, ao perguntar que cor deveria ter uma
despesa em exatos 100%: dentro do plano, então verde. O tom do verde diz se há
folga. Despesa até 89% verde-escuro, 90–100% verde-claro (no limite, mas
dentro), acima de 100% vermelho. Receita 100% ou mais verde-escuro, 80–99%
verde-claro, abaixo de 80% vermelho. O vermelho passou a ter um sentido só —
antes era também "é despesa"; quem diz o tipo é a seta ↑/↓ do grupo. Os
cortes não mudaram, só a cor de cada faixa; a regra mora em
[`radarCores.ts`](src/components/acompanhamento/radarCores.ts).

No fundo claro (grupo e categoria): `#14532d` / `#18713a` / `#7f1d1d`. Nos
cartões, azul-escuro: `#4ade80` / `#bbf7d0` / `#f87171` — os cartões acompanham,
e o amarelo saiu deles também. A separação pelo brilho entre os vizinhos "no
limite" e "estourou" é 1,65 no claro e 2,28 no escuro. O número dos cartões de
Receitas e Despesas continua pintado pelo TIPO (verde e vermelho) — só as
barras seguem a faixa.

**O Radar abre com a RESPOSTA do mês, e cada linha diz quanto resta.**
Pedido do Guilherme em 06/10/2026: "parece um monte de número, se não me traz
algo prático". Duas mudanças, validadas na prévia:

1. **Frase no topo** (`ResumoRadarFaixa`, texto em
   [`resumoRadar.ts`](src/utils/resumoRadar.ts)): "Ainda dá para gastar R$ X
   nas despesas variáveis até o dia 31 · R$ Y por dia · grupos que já passaram
   do plano". O X é o `sobra` de `ritmoDoMes` — o MESMO número do "Ritmo do
   mês" da Início, envelope único da variável. Passou: fundo de erro e "Cada
   gasto variável daqui até o fim do mês sai do saldo". Mês fechado diz como
   fechou; mês futuro não tem frase. Os grupos citados somam TODAS as linhas,
   fixa inclusive — concordam com o vermelho dos cabeçalhos logo abaixo.
2. **O número grande vira o que importa agora** (`destaqueRadar` em
   [`radarCores.ts`](src/components/acompanhamento/radarCores.ts)): despesa
   "resta R$ X" / "passou R$ X", fixa "✓ pago" / "a pagar R$ X", receita
   "falta R$ X" / "R$ X a mais". O "gastou X de Y" vai pequeno ao lado, e o
   **percentual saiu** — a barra já mostra a proporção; ele fica no `title`.
   Barras, cores e faixas não mudaram.

A `prova41` (21 invariantes) exige a sobra da frase igual à do Ritmo, fixa paga
no valor fora dos grupos que passaram, "já" só no mês corrente e nada em mês
futuro. O mobile (`AcMobileView`) não foi tocado.

**O cabeçalho do grupo não contradiz as categorias.** Mesmo dia: o grupo dizia
"usou tudo" ou "resta R$ 0,28" em cima de categorias "✓ pago". Hoje
`destaqueDoGrupo` conta a fixa paga pelo valor PAGO — a sobra de centavos dela
não vira "resta" nem abate o estouro de outra linha —, e grupo só de fixas
pagas é "✓ pago". "Usou tudo" fica para variável exatamente no plano. Uma regra
de "fixa paga" só, `ehFixaPaga`, para a linha e para o grupo. Barras, cores e
o "gastou X de Y" seguem com os totais de verdade.

**O plano se ajusta pelo Radar, e o Radar não fez conta nova por isso.**
Pedido do Guilherme em 06/10/2026: "se eu fiz um planejamento errado para uma
categoria, eu poderia estar ajustando o plano direto pelo radar". Cada
categoria aberta tem "✎ ajustar plano" (`AjustePlanoDialog`): novo valor
(aceita conta), "do próximo mês até dezembro" (marcado) ou "só o próximo", e
"detalhar em itens". Categoria com itens abre direto o `PlanItensEditor`.

**O mês corrente NÃO se mexe**, decidido no mesmo dia. O Radar existe para
mostrar que o mês saiu do plano; trazer o plano até o gasto apagaria o
"passou" e, virando hábito, o "Previsto × realizado" e a "Precisão do plano"
deixariam de mostrar onde o plano erra. O mês na tela é a REFERÊNCIA ("Outubro:
gastou X de Y") e o ajuste vale do mês seguinte a hoje — ou do próprio mês, se
ele for futuro (`mesAlvoDoAjuste` em [`ajustePlano.ts`](src/utils/ajustePlano.ts)).
Dezembro aponta para janeiro do ano seguinte; sem plano lá, a janela avisa.

**As parcelas já lançadas entram na conta** — pedido do Guilherme no mesmo
dia. A fatura grava as parcelas de uma compra parcelada nos meses seguintes,
então novembro já TEM a parcela 4 de 6 antes de começar: é dinheiro
comprometido. Por [`historicoDaCategoria.ts`](src/utils/historicoDaCategoria.ts),
as duas sobre `construirRealizadoMes`, sem soma própria:

- `mediaSemParcelas`: o gasto NORMAL — média dos meses fechados (janela do
  comparativo) sem os lançamentos com parcela. Com elas, a sugestão contaria a
  mesma compra duas vezes.
- `jaLancadoNosMeses`: o que já está lançado em cada mês do ajuste.

A janela lista "Já lançado nos próximos meses", aponta em vermelho o mês em que
o valor digitado fica **abaixo do já lançado**, e oferece "Média sem parcelas +
já lançado, mês a mês": cada mês com o seu valor (novembro com a parcela,
fevereiro sem), e nos meses com algo lançado o plano fica em ITENS — "Gasto
normal" e cada parcela —, para o Planejamento mostrar de onde veio o número.
Saiu o "Usar o que já gastei", que puxava para cobrir o estouro do mês.

**O ajuste vai até o FIM DO PLANO, atravessando o ano** — antes parava em
dezembro, e a parcela 6 de 6 de janeiro sumia; o alerta já ia até o fim do
plano, e as duas telas discordavam. Cada mês é gravado no plano do ano dele.
Parcela que cai depois do fim do plano, ou em ano ainda sem plano, aparece na
lista como aviso ("ainda não há plano para 2027") e não é gravada: o app não
cria plano de ano sozinho.

**"Mês a mês" sem média não zera nada** (`valorMesAMes`): SEM média (categoria
sem mês fechado), é "cobrir o já lançado" — sobe o plano só onde ele não cobre
o que está na fatura e deixa o resto. A primeira versão gravava a média
ausente como zero nos meses sem nada lançado. `prova48` (17 invariantes).

**Com média, só a PARCELA soma por cima dela.** O resto do já lançado é o
próprio gasto normal, só que adiantado: vale o maior entre a média e ele.
Corrigido em 08/10/2026 — antes era média + TUDO o que estava lançado, e a
mensalidade da academia lançada para novembro contava duas vezes (150 de média
+ 150 lançados = 300). O ajuste do Radar e a revisão do plano (abaixo) usam a
mesma função.

**Alerta: o já lançado passa do plano de um mês que ainda não começou.**
Pedido do Guilherme no mesmo dia: "se tenho compras futuras que ficam acima do
planejamento, deveria existir um mecanismo de alerta". `lancadoAcimaDoPlano`
em [`lancadoAcimaDoPlano.ts`](src/utils/lancadoAcimaDoPlano.ts): do mês
SEGUINTE a hoje até o fim do plano, as linhas de despesa de `totaisDoMes` com
realizado acima do previsto — o mesmo "passou" que o Radar daquele mês
mostraria. Nenhuma conta nova; o corrente fica com o Radar e o Ritmo.

**O alerta diz "precisa de revisão de planejamento", e "Revisar agora" abre
UMA tabela.** Pedido do Guilherme em 08/10/2026, no lugar de "já lançado acima
do plano dos próximos meses" e do ajuste uma categoria por vez:

- **Onde:** Início ("Pede sua atenção", entre "passou" e "mês negativo"),
  Radar no mês corrente (`RevisaoPlanoFaixa`, abaixo da frase) e
  Planejamento (a mesma faixa, no topo da Grade). A frase é uma só,
  `textoDaRevisao`: "Algumas categorias precisam de revisão de planejamento"
  ou, com uma, "Academia · Smart Fit precisa de revisão de planejamento", e o
  porquê embaixo.
- **A tabela** (`RevisaoPlanoDialog`): uma linha por categoria e mês —
  já lançado, plano atual e sugerido, editável (aceita conta), tudo marcado.
  Embaixo do sugerido, de onde ele veio ("média R$ 200 + parcela"). "Confirmar
  N meses" grava cada mês no plano do ano dele.
- **A sugestão** é a do "mês a mês" (`valorMesAMes`, acima) e nunca fica
  abaixo do já lançado: confirmar tudo faz o aviso sumir. Com parcela, o mês
  vai em itens ("Gasto normal" + "Bicicleta · 4 de 6"); valor digitado vai só
  como valor. Linha ambígua do plano antigo não é gravada e avisa.
- O mês corrente nunca entra — a regra do ajuste. Âmbar, não vermelho: é
  aviso sobre o que vem, não fato do mês.

Regras em [`revisaoDoPlano.ts`](src/utils/revisaoDoPlano.ts), sobre
`lancadoAcimaDoPlano` e `mediaSemParcelas` — nenhuma conta nova. A
`prova50` (11 invariantes) segue no alerta; a `prova54` (31) cobre a
revisão: a academia, a bicicleta atravessando para 2027, itens, valor
digitado, linha ambígua e o mesmo texto nas três telas.

O Planejamento continua sem mostrar realizado nas categorias: o que entra lá é
o AVISO, não o número gasto.

**A revisão é OPCIONAL: "Manter o plano"** (23/12/2026, Guilherme: "não tem
opção de não fazer alterações; se cancelar ainda fica mostrando a mensagem").
O já lançado vale nos cálculos quando passa do plano, então o plano pode
ficar como está. O botão está na faixa do Planejamento, na janela da virada e
na tabela (sem nada marcado; "Decidir depois" fecha sem decidir). Confirmando
só algumas, as outras mantêm o plano. A escolha é por categoria e mês, em
`revisaoMantida` no plano do ano (sem migração), e `lancadoAcimaDoPlano` a
pula: some do Planejamento, do Radar e da virada. Nenhum valor muda; compra
nova na mesma categoria e mês não reabre, mês ou categoria nova avisa.
[`revisaoMantida.ts`](src/utils/revisaoMantida.ts); `prova147` (15).

**A revisão só grava em categoria com cadastro EXATO e ativo** (nome +
variante, `cadastroPlanejavel`). Linha sem isso aparece na tabela com "!" e o
motivo — variante desativada, categoria que não existe, ou lançamento sem a
variante numa categoria que tem várias — e não é gravada. A primeira versão
caía para o nome sozinho (`cadastroDaLinha`) e, no primeiro uso, 08/10/2026,
gravou "Academia · Martin" e "· Gui" na Academia pura (um por cima do outro) e
"Alimentação · Gui" trocou o plano de novembro de Alimentação por 41,00. O
Radar não lê plano para essas linhas (`buildAllCats` exige cadastro ativo
exato), então gravar nunca faria o aviso sumir. `prova55` (14 invariantes).

**Na fatura, salvar a parcela 1 alinha categoria e variante de TODAS as
parcelas.** Antes só propagava quando categoria, descrição ou valor mudavam:
trocar só a variante deixava as parcelas 2..N sem ela, e esse dinheiro caía na
categoria sem variante (Academia de dezembro em diante). Descrição e valor
seguem indo só quando mudam — uma filha pode ter valor próprio. Correção de bug
em tela congelada, feita em 08/10/2026; salvar a mãe de novo conserta as
compras antigas.
**O valor corrigido numa parcela segue para as SEGUINTES** (22/10/2026,
pedido do Guilherme: lançada 12× de 103,15, só a 1ª foi 103,15 e as outras
103,05). Corrigir a parcela k grava o valor novo de k+1 até N; as anteriores
ficam. Editar uma filha não mexe em categoria nem descrição. Editando parcela
que não é a última, embaixo do valor aparece "Um valor novo vale também para
as parcelas k+1 a N" (computador e celular).

**Parcela não fica em dia que o mês não tem** (21/10/2026, relatado pelo
Guilherme: compra em 29/09, a parcela 5 de 12 sumia da fatura de fevereiro
de 2027, do Radar e do "já gastou"). A fatura grava cada parcela no dia da
compra, e as telas percorrem o mês do dia 1 ao último. Hoje a parcela nova
vai para o último dia do mês (`diaNoMes`), e o que já estava gravado em dia
inexistente é movido ao carregar e volta ao banco na gravação
(`ajustarDiasDasFaturas` em [`diasDaFatura.ts`](src/utils/diasDaFatura.ts));
membro não move, fica com o que o administrador gravar.
No mesmo dia: a janela "valor da fatura" só abre na fatura EM ABERTO de
agora (a que fecha no próximo fechamento); futura, fechada ou paga não pede.
**A janela do valor da fatura só abre com compra NOVA** (29/10/2026, pedido
do Guilherme: "para não ficar pedindo sempre"). Uma vez por dia, e só quando
o total lançado mudou desde a última resposta ou "Pular" (`faturaAtualTotal`
no mês da fatura); igual ao informado, não pede. `pedeValorDaFatura` em
[`pedirValorDaFatura.ts`](src/utils/pedirValorDaFatura.ts); `prova105` (9).
No celular a pílula da diferença tem duas linhas (valor e palavras), no
Cartão, Banco e Dinheiro: numa linha ela cobria o valor informado.
**No celular, a fatura também se informa** (29/10/2026, pedido do
Guilherme, opção A no card: "penso no usuário que irá usar apenas no
celular"). No topo azul do Cartão, embaixo do total, o botão "Fatura no
[cartão]" no desenho do "No Sicredi" do banco, com as palavras do 5º card do
computador ("✓ igual ao Compass", "falta lançar R$ X"). Tocar abre a mesma
`FcModal`, como folha (`folha`). A janela que abre sozinha na fatura em
aberto já tentava abrir no celular, mas não era desenhada lá.
**Trocar de cartão leva à fatura em aberto do novo, se a tela estava na
do anterior** (28/10/2026, relatado pelo Guilherme: Sicredi fechado em
dezembro, XP ainda aberto em novembro, e a troca deixava dezembro). Revê o
"trocar de cartão mantém o mês" de 22/10 só nesse caso: mês olhado de
propósito, que não é a fatura em aberto do cartão anterior, fica.
`faturaAbertaNaTela` em `lancarPorMes.ts`; computador e celular; `prova103` (9).

**Compra NO DIA do fechamento já vai para a fatura seguinte** (23/10/2026,
pedido do Guilherme: "se fecha dia 22, lançamento no dia 22 deve ir para a
próxima fatura"). Antes só a partir do dia seguinte. Uma regra só,
`mesDaFaturaDaCompra` (`dia < fechamento`; fechamento além do fim do mês vale
no último dia), lida pelo Lançar, Lançamentos, Norte, primeiro acesso,
Simulador e `mesDoGastoNoCartao`; a tela da fatura (`routeToNext` e o selo
"próxima") usa `>=`. O "melhor dia para comprar" do Simulador passou a ser o
próprio dia do fechamento. Compras já gravadas não mudam de fatura.

**Na fatura, a data da compra vazia é HOJE** (27/10/2026, bug relatado
pelo Guilherme: o campo sugeria o dia selecionado no mês da fatura, "24/11").
Computador e celular: o placeholder e a linha embaixo mostram hoje, e lançar
com o campo vazio grava como se a data de hoje tivesse sido digitada
(`dataCompraPadrao` em `FcShared.tsx`); a fatura segue a regra do fechamento.
No mesmo dia, pedido dele: ao lado do campo há um botão de calendário que
abre o mês para clicar no dia (`CalendarioMes`, o desenho do campo Dia
de Lançamentos, com setas para trocar o mês); escolher é o mesmo que digitar.
O mesmo calendário, ainda no mesmo dia: no Dia de Lançamentos do celular
(Banco e Dinheiro, no lugar da lista; só o mês da tela) e no "Outro dia" do
Lançar (até hoje, no lugar do seletor do sistema). No celular ele abre no
meio da tela.

**O nome de uma compra PARCELADA se troca pelo plano, e vale para todas as
parcelas.** Pedido do Guilherme em 11/10/2026: a fatura grava compra sem
descrição com o nome da categoria (`fDesc.trim() || fCat`), e a revisão copia
esse texto para os itens ("Cursos / Palestras · 4 de 6"). Na revisão (o nome
da parcela é tocável) e no editor de itens do Planejamento (a parcela mostra
só o nome, com "4 de 6" ao lado), trocar o nome grava em
[`renomearCompra.ts`](src/utils/renomearCompra.ts): a `descricao` de todas as
parcelas na fatura (id `<base>-<p>` no mesmo cartão) e os itens
"<antigo> · k de N" das linhas da mesma categoria, em todos os anos. Só
texto, nenhum valor. O item acha a compra pela parcela lançada no mesmo mês
com o mesmo nome, número e total (`compraDoItem`) — por isso funciona também
para itens gravados antes. `realizadoMes` passou a levar `compra` (cartão +
id base) junto da parcela, informativo. Item que não é parcela não muda.

**Categoria com lançamento no mês: o editor é UM campo, o valor planejado.**
Pedido do Guilherme em 11/10/2026: "um campo com valor planejado da
categoria que precisa ser igual ou superior da soma do que já tem lançado";
a primeira versão (itens "ainda vou gastar") foi recusada no mesmo dia —
"estranho adicionar item se não sei o que irei gastar". Com algo lançado, o
`PlanItensEditor` vira `EditorLancado`: "Valor planejado de {mês}" e, embaixo,
a lista do já lançado (à vista e parcelas, só leitura; o nome da parcela se
troca para a compra inteira). Mês FUTURO: abaixo do lançado não salva, e o
campo abre no maior entre o plano e o lançado. Mês corrente e passado: só
avisa — a regra do ajuste (o plano não sobe para cobrir o gasto do mês) — e,
abaixo, grava só o valor (`editarValor`). Acima, grava em itens: cada
lançamento + "Outros gastos". Em mês futuro a célula com lançado sempre abre
o editor (`LancadoNoMesContexto`, um `construirRealizadoMes` por mês), e
EMBAIXO DO VALOR, sem abrir nada, aparece "já gastou R$ X" (receita: "já
recebeu"), o termo do Radar, no computador e no celular (17/10/2026, pedido
dele). O selo "N itens" saiu: a célula mostra o total, não a quantidade.
No mesmo dia o `PlanModalMeses` ganhou o cabeçalho azul das outras telas
(ícone em círculo, "PLANEJAMENTO 2026", título branco com as setas ao lado,
"Ano inteiro" e ✕ à direita; no ano inteiro o título é "Janeiro – Dezembro")
e os meses das colunas por extenso, numa caixa: o atual em `#1e3a8a` com
"mês atual", os outros em `#eef2f8`. As setas ficam paradas ao trocar de mês: o título
reserva a largura do maior nome possível da janela (mesmo dia, pedido dele). Um "fechado / previsto" embaixo dos
outros meses foi recusado no mesmo dia.

**Toda janela tem esse cabeçalho: `ModalTopo`** (17/10/2026, pedido do
Guilherme: "verifique nas outras telas de modal"). Azul de ponta a ponta,
ícone desenhado no círculo, rótulo em maiúsculas, título branco e ✕
redondo; corpo branco embaixo. Vale para as janelas centrais e para as
folhas de baixo do celular (`raio`, sem o tracinho de arrastar). Com
`setas`, o título tem largura fixa (`larguraTitulo`): as setas do mês não
mudam de lugar com o nome do mês. Janela nova usa o `ModalTopo`, nunca um
título escuro sobre branco. Ficou de fora o menu "Mais" (lista de atalhos,
não janela) e os avisos rápidos (toasts).

**Não há alerta no momento de lançar a compra**, decidido pelo Guilherme em
06/10/2026 — não por Lançamentos estar congelado, mas pelo mesmo motivo de o
ajuste não mexer no mês corrente. Um aviso na hora do lançamento convida a
"corrigir" o plano ali, e o mês que mais aparece nessa hora é o atual: subir o
plano de outubro para caber a compra apagaria do Radar que outubro passou. E
ele não faz falta: a parcela 1 é realizado e já aparece no Radar e no Ritmo, e
as seguintes são pegas pelo alerta acima, que é recalculado assim que a compra
é salva. Não reabrir sem pedido explícito.
Em 21/10/2026 (pedido do Guilherme) saiu também o "Alerta de orçamento"
antigo de Lançamentos, que abria ao lançar acima do plano + tolerância e
oferecia subir o plano do mês corrente; com ele saíram de Preferências a
"Tolerância de Alerta", a "Sensibilidade" e o "Método de Sugestão" (estas
duas eram da Revisão mensal). As colunas `percentual_alerta`,
`desvio_min_perc` e `metodo_sugestao` ficam no banco, sem ser lidas.

Isto só GRAVA no plano — `comValor` / `comItens`, as funções do Planejamento —,
e o Radar relê. A linha CRU é achada por [`linhaDoPlano.ts`](src/utils/linhaDoPlano.ts):
id do cadastro, depois o par (nome, variante), e o nome só se for único. Plano
antigo com duas linhas do mesmo nome sem variante é **'ambigua'**: a janela
explica e manda para o Planejamento, em vez de chutar uma das duas. O
Simulador usa a mesma busca. O botão vem por contexto
(`ajustePlanoContexto.ts`); o mobile (`AcMobileView`) não tem provedor e não
mostra. `prova47` (14 invariantes).

**Cada categoria do Radar diz se é FIXA ou VARIÁVEL**, num marcador ao
lado do nome — pedido do Guilherme em 06/10/2026, porque a memória do saldo
final divide por isso (fixas pagas e a pagar × variável a realizar). Vem do
cadastro; sem cadastro ("Outras", categoria excluída), sem marcador.

**Os cabeçalhos de grupo são CINZA (`#e6ebf1 → #d8dfe8`), com borda `#c3ccd8` e
texto escuro.** Empilhados, os escuros pesavam demais; passou no mesmo dia pelo
azul médio e pelo azul-claro de Lançamentos. O cinza é neutro e não puxa o tom
das cores. Ficou um pouco mais escuro que o primeiro (`#e2e8f0`) para se
destacar do branco das categorias (1,34 contra 1,23) — mais escuro que isso, os
dois verdes se confundiriam. Medido no `#d8dfe8`: 6,79 / 4,52 / 7,46; nome
`#1e3a8a` 7,71. Fontes: grupo 14px, categoria 12px.

**Os cartões do topo e o rodapé continuam no azul-escuro**, com `RADAR_COR_AZUL`:
`#86efac` / `#fde047` / `#f87171`. O vermelho é o da caixa Saídas de
Lançamentos, e é **EXCEÇÃO À REGRA DE CONTRASTE, decidida pelo Guilherme**: dá
3,15 como texto no cartão (18px, abaixo dos 18,7px de texto grande). Ele
escolheu sabendo — o `#fecaca`, que passa, lia como rosa. Não "consertar" sem
falar com ele. No rodapé negativo o fundo é vermelho e o número fica `#fecaca`
(5,74): `#f87171` ali daria 3,00. Resultado: dois vermelhos na tela, o mínimo
possível — um para o azul-escuro, outro para o claro. **Os números acima que
citam `#4ade80`, `#fca5a5` e o azul médio são de versões anteriores.**

**O TIPO do grupo é uma seta; a barra diz o STATUS.** O nome fica em branco,
16px, do tamanho dos números. Antes dele, a mesma seta dos cartões do topo:
**↑ verde** para receita, **↓ vermelha** para despesa — quem vê o grupo liga a
seta ao cartão "↑ Receitas" / "↓ Despesas". Pedido do Guilherme, depois de
ver o nome inteiro colorido em 20px: grande demais, e o vermelho do nome
competia com o vermelho da barra, que quer dizer "estourou". A seta é **desenhada**
(SVG 16×16, traço de 3px), e não o caractere "↑": o caractere é um traço fino
em quase toda fonte, e o negrito quase não o engrossa.
Os lançamentos, ao abrir uma categoria, continuam no painel claro de antes.

**"Atenção" é amarelo, não laranja.** Foi laranja por algumas horas, a pedido
— o âmbar antigo parecia laranja no azul, porque o azul realça o lado quente do
amarelo. Trocado no mesmo dia: laranja e vermelho têm quase o mesmo brilho
(1,22:1 entre as barras), e para quem tem daltonismo vermelho-verde "chegando
no limite" e "estourou" viravam a mesma barra. O amarelo se separa do vermelho
pelo brilho (1,81) e casa com o aviso do otimista na barra do rodapé.

**Tentativa descartada, para não repetir:** uma cópia da tela, `/radar-previsto`,
com um bloco "Como o mês termina" em acordeão — receitas previstas, fixas a
pagar, variável a realizar e fatura, cada uma abrindo grupo → categoria.
Construída e publicada em 26/09/2026, e abandonada no mesmo dia pelo
Guilherme: não chegou no modelo que ele queria. Na análise ficou um aprendizado
que vale para qualquer acordeão futuro: **o saldo atual não se abre por
categoria**. O realizado por categoria conta a compra no cartão quando ela
acontece; o saldo do banco só quando a fatura é paga. Abertas por categoria, as
linhas não somariam o saldo atual — ele só fecha aberto por conta.

Da cópia sobreviveram as funções: `detalharProjecaoDaConta` e `detalharPrevisto`
são o que alimenta a memória consolidada.

O número sai de `detalharPrevisto(ano, mes, deps, { comoAbertura: true })` — o
mesmo laço de `saldoTotalNoFim`, que virou o embrulho dela. O `comoAbertura` é o
que faz o mês corrente projetar até o dia 31: sem ele o previsto sairia igual ao
saldo atual.

**O que tem de bater entre as contas e o Radar é o saldo inicial e o final —
não o movimento.** Dentro do mês a pergunta é outra: quanto foi realizado
contra o que estava planejado. Decidido em 08/09/2026, depois de uma rodada
inteira tentando fazer o total de Despesas igualar a saída da conta.

Isso é o que decide o destino da **transferência entre contas próprias**: ela
fica **fora do realizado**, filtrada na origem por `ehTransferencia` dentro do
`realizadoMes`. Não é receita nem despesa — o dinheiro só trocou de conta — e
por isso não existe linha nem grupo para ela em tela nenhuma. O que ela move
continua no saldo das contas, que é onde precisa aparecer.

Tentativa descartada, para não repetir: dar a ela o grupo "Finanças" com a linha
marcada como informativa. Fazia o total de Despesas igualar a saída da conta,
mas ao custo de listar como categoria uma coisa que não é despesa.

**Ainda assim, todo realizado que não é transferência tem de estar em algum
grupo.** A soma dos grupos de Despesas ficava abaixo da saída das contas —
12.008,11 contra 12.706,83 num mês real. Os grupos eram montados só a
partir do cadastro de categorias, então todo realizado sem cadastro vivo não
entrava em grupo nenhum e sumia do total: **"Transferência"**, que é uma string
literal escrita por `lancar()` e nunca foi uma categoria, e qualquer categoria
**excluída ou desativada** com movimento no mês.

Hoje o `extraCats` de [`evolucaoCalcs.ts`](src/components/acompanhamento/evolucaoCalcs.ts)
joga esse dinheiro em **"Outras"**, e o Radar sempre inclui `__sem_grupo__` na
lista de grupos. O grupo fica vazio e não é renderizado quando não há nada nesse
caso. A regra: **linha do plano** só aparece se a categoria existir e estiver
ativa (senão uma exclusão ressuscita); **dinheiro que se moveu** aparece sempre,
nem que seja em "Outras".

Consequência aceita: a saída da conta de origem fica **maior** que o total de
Despesas, pelo valor transferido. É correto — o dinheiro saiu de lá e entrou na
outra conta —, e o saldo das duas contas mostra isso.

A fatura continua fora: ela entra pelo lançamento do cartão, não pela categoria
homônima.

**Fixa confirmada conta mesmo com a categoria desativada, e o valor sai de
`valorFixaNoMes`.** Eram duas divergências no mesmo laço de
[`realizadoMes.ts`](src/utils/realizadoMes.ts):

1. ele filtrava `c.fixa && c.ativa`, enquanto `movimentoDoMes` acha a fixa pelo
   id e não olha `ativa`. Desativar a categoria depois **não desfaz o
   pagamento** — a saída seguia no extrato e não virava linha nenhuma no Radar.
   Hoje ela conta e cai em "Outras", já que não há cadastro ativo para agrupá-la.
2. o valor vinha de `acharPlanCat` (nome + variante), e o da conta vinha de
   `valorFixaNoMes` (**id primeiro**, depois nome). Com plano antigo as duas
   achavam linhas diferentes. Agora só existe `valorFixaNoMes` — ela já casa
   contra o plano resolvido, então `Financiamento · Casa` continua certo.

**A fatura confirmada com valor ajustado NÃO gera linha de reconciliação.**
A despesa acontece na **compra** — é assim que ela se compara ao plano — e o
que sai da conta é o **pagamento**. Confirmar a fatura com outro valor (juros,
IOF, compra não lançada, arredondamento) separa os dois, e essa diferença fica
no **saldo**, não numa categoria.

**Tentativa descartada, para não repetir:** houve uma linha `Ajuste de fatura ·
<cartão>` valendo `override − compras`, criada em 08/09/2026 para fazer o total
de Despesas igualar a saída da conta. Ela nasceu de um objetivo que foi
abandonado no mesmo dia — o que tem de bater é o saldo inicial e o final, não o
movimento — e sobrou como ruído: 3 centavos listados como se fossem uma
despesa. Removida em 09/09/2026 a pedido do Guilherme.

Se um dia o juro do cartão precisar aparecer no Radar, o caminho é uma
**categoria de verdade**, lançada como qualquer outra, e não um valor sintético
derivado da diferença entre duas contas.

Do mesmo commit sobreviveu, por valer sozinho: `EvolucaoLinha` mostra realizado
`!== 0` e não `> 0`, senão um valor negativo — estorno maior que a compra —
sumia num travessão.

**O mês corrente tem dois saldos, e os dois estão certos** — isso vale em
**Lançamentos**, onde a cascata projeta dia a dia. "Quanto tenho hoje" é o
realizado, bate com o extrato do banco; "com quanto abre o mês que vem" já
desconta o que falta acontecer até o dia 31. É o `comoAbertura`. Sem a
distinção, ou o saldo do dia mente, ou o mês seguinte abre ignorando as contas
a pagar.

**Variável no mês corrente vale `max(0, planejado − realizado)`, por
categoria.** Plano de 1.000 em mercado com 200 gastos projeta os 800 que
faltam; com 1.200 gastos projeta 0, e vale o realizado que já está no extrato.
Decidido em 08/09/2026.

Antes o mês corrente não projetava variável nenhuma. O motivo era legítimo —
somar o planejado por cima dos lançamentos reais contaria o mesmo gasto duas
vezes —, mas a saída escolhida (não somar nada) deixava o saldo final previsto
otimista: escondia dinheiro que já se sabe que vai sair. A fórmula do
`max` sempre existiu no complemento da fatura; agora vale nos dois.

**O realizado soma extrato, dinheiro E fatura.** `tipoMovimento` na categoria é
a **intenção** de onde pagar — uma previsão de uso do cartão —, não uma trava.
Mercado planejado no banco e pago no cartão consumiu o mesmo plano. Decidido
pelo Guilherme em 08/09/2026.

Quem calcula é `faltaVariavelDoMes` em [`saldoConta.ts`](src/utils/saldoConta.ts),
e tanto a cascata de Lançamentos quanto a projeção do Radar chamam **essa**
função. O número dela é, por construção, o mesmo **"Disponível"** que o Radar
mostra na linha da categoria: mesmo mês, mesmos dois números. Mês futuro cai
nela também — sem lançamento, o realizado é 0 e sobra o plano inteiro.

Antes eram três contas para a mesma pergunta, e elas divergiam: o Radar somava
tudo por categoria, a projeção olhava só o extrato, e a fatura em aberto usava
um agregado (`planejado do cartão − total lançado na fatura`) que não sabia de
qual categoria veio cada compra. Plano de 1.000 com 200 no débito e 500 no
cartão dava **300** no Radar e reservava **800** no saldo previsto. Pior: os
mesmos 500 abatiam o orçamento do cartão sem abater o da própria categoria.

O rateio não muda o total, só o endereço:

- categoria de banco/dinheiro → a conta de débito dela;
- categoria de cartão → a conta que paga o cartão em aberto de vencimento mais
  cedo, enquanto aquela fatura não fechou. **Fechada, já confirmada, ou sem
  cartão nenhum, a sobra vira sobra de banco** — conta de débito da categoria
  (ou a preferida), no último dia do mês.

**A sobra de categoria de cartão nunca vai para a CARTEIRA, e isso é aceito.**
Revisto em 11/09/2026 num caso real: Reparo/Manutenção é categoria de cartão
com 1.500 planejados, e o prestador só aceita espécie. Sem fatura em aberto, o
fallback jogou os 1.500 na conta preferida — o Sicredi parecia 1.377,53 mais
apertado do que é, e a carteira, folgada. O **total do mês não muda**, e o
pagamento em si funciona: `tipoMovimento` é intenção, não trava, e o realizado
soma extrato, dinheiro e fatura.

Decidido deixar como está. O conserto de verdade não é mudar o fallback — é
poder dizer "este mês esta categoria sai em espécie" sem reescrever o cadastro,
e hoje esse conceito não existe: `contaDebitoId` só aponta para banco, e a
carteira só é alcançada por `tipoMovimento`. Quem precisa disso agora troca o
`tipoMovimento` da categoria para dinheiro.

**Sobra do plano não atravessa o mês.** O plano é do mês e o mês é o limite:
gastar menos que o planejado é economia, não saldo acumulado — mês que vem tem
plano e limite próprios. Decidido pelo Guilherme em 08/09/2026, o que descartou
o modelo de transbordo (sobra de setembro entrando na fatura de outubro).

Foi esse mesmo princípio que resolveu o fechamento do cartão. Antes, a sobra de
categoria de cartão **sumia** da previsão no dia do fechamento: medido, 1.500
viravam 0 no dia 21 sem terem sido gastos. O fechamento é um fato sobre o
**cartão**, não sobre o plano — se aquele dinheiro ainda vai sair no mês, sai
por outro meio. Categoria de banco já era projetada até o último dia; agora as
duas se comportam igual.

Preço assumido: gasto que de fato vai para a fatura seguinte deixa os últimos
dias do mês subestimados. Antes ficavam superestimados. Errar para menos é o
lado certo de errar num app de finanças.

O realizado é do **MÊS**, não da conta — um gasto pago por outro banco também
consumiu o plano da categoria. Só a **sobra** se atribui a uma conta, e é isso
que mantém a soma por conta igual ao total.

**Fixa vencida e não confirmada é ATRASADA, não inexistente.** No mês corrente
ela conta na projeção, lançada em **hoje** em vez do dia vencido. Decidido em
09/09/2026.

A regra "fixa só conta quando confirmada" foi decidida em 31/08 para o
**realizado** — para o saldo do dia não mentir sobre o extrato. A cascata de
Lançamentos aplicava ela também à **projeção**, e aí uma conta vencida e não
paga sumia do fim do mês. `projecaoDaConta` nunca olhou dia nenhum, então o
Radar sempre a contou: as duas telas discordavam sobre o mesmo mês, medido em
645,00 num caso real. O mesmo valia para a fatura em aberto com vencimento já
passado, que era descartada da cascata.

Lançar em **hoje**, e não no dia vencido, é o que preserva o saldo dos dias
passados: `NleExtrato` desenha o saldo de dia passado com
`saldoIni + entradasConf − saidasConf`, só o que foi confirmado, então nada
ali se move.

**Mês fechado continua sem projetar nada.** Lá não se presume: a fixa de agosto
que ninguém confirmou não vira despesa em setembro nem em agosto.

**O saldo final previsto abre a memória de cálculo ao ser clicado.** Ela sai da
própria cascata: a mesma passagem que soma o saldo classifica cada parcela num
balde (`Memoria`, em [`NleShared.tsx`](src/components/novoLancamentoExtrato/NleShared.tsx)).
Uma segunda função para explicar o número acabaria discordando dele — foi o que
aconteceu em toda tela deste app onde havia dois caminhos para a mesma pergunta.
Linha zerada não aparece: quem só tem lançamento não lê sobre fatura estimada.

**Tentativa descartada, para não repetir:** desenhar `Gastos variáveis a
realizar` e `Fatura estimada` como linhas no dia, junto dos lançamentos.
Tecnicamente correto e recusado pelo Guilherme em 08/09/2026 — misturar
previsão com lançamento no mesmo lugar confunde, e a tela já está cheia. A
informação é a mesma; o lugar é que era errado.

O painel pinta **fundo próprio** (`#0f2878` / `#7f1d1d`) em vez de herdar o do
cartão. A caixa do mobile usa `COR.azulMedio` (`#2563eb`), mais claro que o
limite de `#1e40af`, e sobre ele o verde e o vermelho claro reprovariam.
Medido: branco 10,4:1 e 9,9:1; `#86efac` 4,8:1 e 7,1:1; `#fecaca` 4,6:1 e
6,8:1; label a 75% 5,1:1 e 6,1:1.

**Receita variável entra pela MESMA fórmula.** Ficava de fora por medo de chutar
entrada, e o resultado era um saldo torto para baixo: o mês reservava o que
ainda falta gastar e ignorava o que ainda falta receber. Quem escreveu o plano
já disse que espera receber — não é chute do app. Decidido em 08/09/2026, ao
comparar com a planilha do Guilherme, onde a diferença dava 663,08 de "Clientes
a Receber" previstos e não recebidos.

Vale para as duas telas, pela mesma função. A receita cai na conta de depósito
da categoria (`contaDebitoId`, ou dinheiro), nunca num cartão.

**Como reconciliar com uma planilha externa.** A memória de Lançamentos é de UMA
conta; uma planilha costuma ser o consolidado. Comparar as duas direto acusa uma
diferença que é só o saldo das outras contas — foi o que aconteceu com os
1.269,72 de Caixa e dinheiro. O número comparável é o **Saldo final previsto do
Radar**, que soma bancos e dinheiro.

A outra diferença legítima é o clamp: a planilha faz `previsto − realizado` no
total, então categoria que estourou abate a que sobrou. O app calcula por
categoria e para no zero, por decisão registrada acima.

**Toda categoria tem repetição: anual ou temporária.** Desenhado com o
Guilherme em 06–07/10/2026 para a fixa ("IPVA, IPTU, seguro são despesas
fixas mas acabam em x parcelas") e estendido a QUALQUER categoria, fixa ou
variável, em 08/10/2026. Regras em [`recorrencia.ts`](src/utils/recorrencia.ts);
coluna `recorrencia` em `categorias` (migração 013, rodada por ele ANTES do
código — o app grava categoria com todas as colunas).

- **Cadastro:** "Repetição: Anual | Temporária", em toda categoria.
- **Planejamento, ao digitar um valor** (só quando o valor mudou):
  - anual → o valor se repete SOZINHO do mês seguinte até dezembro, com o
    aviso "Repetido até dezembro". Fica de fora só o mês com OUTRO valor (o
    reajuste de julho) ou detalhado em itens (a parcela do Simulador) —
    gravar só o valor apagaria o detalhe sem ninguém ver. Para esses abre
    `RepetirValorDialog`, desmarcados: "Em julho o valor planejado é R$ 520.
    Trocar por R$ 350?". Mês vazio não é diferente. `separarDestinos`.
    Desde 21/10/2026 (pedido dele) a janela é uma TABELA: caixa, mês,
    planejado e "Valor de troca" editável (começa no digitado); editar o
    valor marca o mês. Botões Manter · Alterar todos · Alterar marcados.
  - temporária → "Quantas parcelas?" ("3 parcelas · até maio"), e cada mês
    vira item "IPVA · 1 de 3". "Só [mês]" deixa só o digitado.
- **Assistente:** temporária ganha "Parcelas até [mês]" na linha da
  categoria, com os itens "1 de N".
- O resto não muda: Lançamentos, contas a vencer, previsão e Radar seguem o
  valor de cada mês do plano.

Consequência aceita: toda variável já cadastrada é anual (o padrão da coluna)
e passa a se repetir sozinha ao digitar. Quem não quer, marca temporária.

**Mensal e Parcelada, em toda categoria** (20/10/2026, Guilherme). No
cadastro, "Anual" virou **Mensal** e "Temporária" virou **Parcelada**. A
parcelada pergunta no modelo do cartão: "Em quantas vezes?", "3x · até
maio", com "Só [mês]" para o avulso (no Planejamento e no assistente).
Vale para fixa e variável: no mesmo dia a escolha passou umas horas só na
fixa ("variável é quase uma fixa, um teto do mês") e voltou, porque Viagem
é variável e não se repete (parcela de viagem feita ou reserva para a
próxima). O banco segue com `anual` / `temporaria`, sem migração
(`ehParcelada` em `recorrencia.ts`). Reservar para viagem é guardar, não
gastar: uma "caixinha"/objetivo fica para outra rodada.

**O "Até quando?" saiu** a pedido do Guilherme em 08/10/2026 — era o fim da
anual (financiamento até mar/2029), que atravessava os anos com plano e zerava
os meses depois do fim no copiar ano e no assistente. A coluna
`recorrencia_fim` continua no banco, mas o app não lê nem grava: o que está
nela fica como estava.

Numerar a parcela do financiamento ("15 de 48") exigiria o mês da 1ª parcela no
cadastro — oferecido e não pedido. IPVA pelo final da placa: segunda etapa, se
fizer falta (o perfil não tem estado, e o calendário muda por UF e por ano).
`prova51` (5 invariantes) e `prova53` (8).

**O "Reajuste %" saiu da barra; o Copiar ano tem ATUALIZAÇÃO DE VALOR**
(22/10/2026, pedido do Guilherme). Copiar ano oferece "Copiar [ano
anterior]" (mesmos valores) e "Copiar com atualização", que abre
uma tabela por GRUPO (receitas e despesas): planejado do ano anterior nos
meses copiados, um % ao lado (só aumento) e "Fica em [ano]". O % vale para
cada categoria do grupo (nos itens, menos os do Simulador); sem % copia
igual. A barra ficou com Copiar ano e Zerar; o filtro fixas/variáveis, a
redução e a escolha de meses do reajuste antigo saíram. Se o ano de destino já tem
plano, a cópia pergunta "O ano de [ano] já possui planejamento. Deseja substituir?"
antes de gravar.

**A barra de ferramentas do Planejamento ficou com Reajuste %, Copiar ano e
Meta** (a Meta saiu no mesmo dia, ver acima) (13/10/2026, escolha do Guilherme no card). "Copiar mês" e "Aplicar
valor" saíram: a repetição da categoria faz o trabalho deles, e copiar um mês
levava "IPVA · 1 de 3" para o ano inteiro (a temporária virava permanente).
Corrigidos junto: o filtro fixa/variável do Reajuste acha o cadastro pelo id
e depois pelo par (nome, variante) — só o nome pegava a primeira variante; o
Copiar ano casa a linha do mesmo jeito (antes "Seguro · Civic" caía em
"Seguro · March"), não leva parcelas de COMPRAS (`paraCopiarAno`: rótulo
"<x> · k de N" com x diferente do nome da categoria; a parcela da própria
temporária fica, o IPVA volta todo ano) e só grava do mês de hoje em diante
no ano corrente — os meses fechados guardam o plano com que foram medidos.

**Itens dentro do valor do plano: Mercado = Supermercado 800 + Feira 300.**
Pedido do Guilherme em 06/10/2026, sobre modelo validado: ele somava por fora
e não queria criar categoria. **Variante não serve para isso** — cada
variante é uma categoria (cadastro, linha própria no Radar, escolha a cada
lançamento). (Desde 09/10/2026 há a categoria MÃE: variantes variáveis de uma
categoria cadastrada também sem variante somam nela — ver "Categorias e
variantes".)

A regra: **`v[mes]` continua sendo a verdade; `itens` é o detalhe dele.**
Nenhum leitor do plano sabe que os itens existem, e por isso nenhum número do
app se move. Tudo em [`itensPlano.ts`](src/utils/itensPlano.ts):

- `comItens` grava itens e `v` = soma; `null` tira o detalhe e mantém o total.
- `comValor` grava só o valor e tira os itens daquele mês.
- `itensDoMes` só devolve itens que ainda somam `v`. É a rede de segurança
  para quem grava `v` sem saber dos itens — o ajuste do alerta de desvio em
  Lançamentos, a fatura em Configurações, o Simulador. Não mexer neles por
  isso (Lançamentos está congelado): a célula mostra o valor novo, sem detalhe.
- `mergeCats` leva os itens junto; copiar mês e copiar ano levam o detalhe;
  reajuste % escala cada item.
- Célula com itens (`PlanCelulaEditavel`) abre o editor em vez de deixar
  digitar por cima. "detalhar em itens" / Ctrl+Enter abre o editor começando
  pela conta digitada (`partesDaConta`). O editor é `PlanItensEditor`, aberto
  por contexto (`itensContexto.ts`) e desenhado uma vez em `Planejamento.tsx`.
- `ItemPlano.simulacaoId` já existe e o editor mostra o item travado — é a
  próxima etapa: o Simulador integrar como item, somando, e desfazer tirando
  só os itens dele.

`prova45` (17 invariantes).

**A Grade mostra os doze meses numa linha, com setas.** Pedido do Guilherme
em 06/10/2026: na grade de 4 × 3 "alguns meses ficam escondidos" — os de baixo
caíam fora da tela. `PlanFaixaMeses`: 4 cartões por vez (3 no tablet, 2 no
celular), seta anda UM mês, scroll nativo com snap (arrastar no celular, ← →
no teclado com o foco na faixa). Abre com o mês corrente visível — nos quatro
últimos do ano, a faixa encosta em dezembro e ele não é o primeiro. A fileira
Jan–Dez em cima pula direto e marca os meses na tela; o corrente vai
sublinhado. Os cartões (`PlanCardMes`) não mudaram.

**O Planejamento é UMA tela, e tem UMA fonte para cada número.** Os cartões da
Grade e o modal que abre ao clicar num mês —
leem saldo inicial, saldo final e os totais do mês do mesmo objeto,
`plan.previsto`. Grupo se soma com `agrupar` e `somaDoGrupo` de
[`types.ts`](src/components/planejamento/types.ts), e não há segunda cópia.

**Em 06/10/2026 o Planejamento virou uma tela só**, pedido do Guilherme, depois
que a Grade passou a mostrar os doze meses numa linha:

- **A Lista e o Painel saíram.** Editavam as mesmas categorias, mês a mês,
  que o modal edita, com a mesma célula.
- **O modal do mês mostra 3 meses** (`PlanModalMeses`): a partir do clicado (2
  no tablet, 1 no celular), setas de um mês, e **"Ano inteiro"** troca a janela
  pelos doze dentro dele — para não perder a visão do ano, que era a força do
  Painel. O desenho é o do modal de um mês de antes, **limpo**: categorias
  agrupadas com o valor editável e, no pé, a faixa azul com Receitas, Despesas
  e Resultado de cada mês, presa ao rolar (o que muda enquanto se edita).
  Houve uma versão com o Painel inteiro dentro do modal (saldo inicial e final
  e o resumo em faixas azuis no topo), recusada pelo Guilherme no mesmo dia:
  saldo inicial e final já estão no CARTÃO logo atrás, e repeti-los era ruído.
  Não repetir — mas o rodapé de Receitas/Despesas/Resultado fica, ele pediu de
  volta.
- **O nome da categoria no modal abre o ajuste do Radar**
  (`AjustePlanoRadar`, pelo `AjustePlanoContexto`): já lançado nos próximos
  meses, média sem parcelas, "mês a mês". Referência: o primeiro mês do modal;
  vale do mês seguinte a hoje em diante, como no Radar. A célula continua
  editando qualquer mês — é ali que se planeja; o nome é o atalho para corrigir
  daqui para frente.
- O menu lateral perdeu os subitens Grade/Painel/Lista. `?modo=painel`,
  `?modo=lista` e `?modo=planilha` caem na Grade.
- **Mês fechado mostra "Fechou em" no cartão**, logo abaixo do saldo final
  previsto, com "▲ R$ X acima" ou "▼ R$ X abaixo" do previsto. É o
  fechamento real (`saldoFinalReal`, bancos e dinheiro — o mesmo número que
  abre o mês seguinte e que o Radar mostra), ao LADO do previsto, nunca no
  lugar dele: a regra de não misturar realizado no plano continua. Como o mês
  parte do saldo real, a diferença é só o que aconteceu dentro dele.

**A Planilha foi removida em 10/09/2026**, substituída pelo Painel: mostravam
a mesma coisa, e ela carregava cópias próprias do agrupamento e da soma de
grupo. Link antigo com `?modo=planilha` cai na Grade, que é o padrão — não
quebra favorito nem histórico.

O modal do card também somava os totais do mês por conta própria, com um
filtro próprio de `hasFaturaCat`. Dava o mesmo número, mas por duas contas que
concordavam: ele nem recebia o `previsto`. Hoje recebe.

**O Planejamento não mistura realizado com projetado nas categorias.** Receitas
e Despesas de um mês são **sempre** a soma das categorias do plano, inclusive em
mês fechado. A realidade entra num ponto só: o **saldo inicial**, ancorado no
fechamento real do mês anterior quando ele é conhecido. Decidido pelo Guilherme
em 09/09/2026.

A identidade que a tela garante, mês a mês:

> saldo inicial + receitas planejadas − despesas planejadas = saldo final

Antes, `calcSaldos` trocava o plano pela âncora (`ancora.te` / `ancora.ts`) nos
meses fechados, e o saldo final desses meses era pinado no real. O resultado era
uma tela onde o total de Despesas discordava das categorias listadas logo abaixo
dele — no Painel os dois números ficavam um em cima do outro. Quem somava as
categorias concluía, com razão, que a conta não fechava.

**O fechamento real não se perde.** O de agosto aparece como o **saldo inicial de
setembro**, que é onde ele pertence: comparar "planejei fechar em X" com "abri
setembro em Y" é a leitura útil; sobrescrever o X pelo Y apagava a pergunta.

**Ano FUTURO abre com o saldo final PREVISTO de dezembro do ano anterior**,
nunca com o real. Relatado pelo Guilherme em 08/10/2026: planejou 2027 e
janeiro abria com o saldo de hoje no banco. O ano futuro tinha `ancoraMes =
-1`, e no `calcSaldos` o `fechado(-1)` dava verdadeiro — janeiro ancorava
num dezembro que ainda não fechou. Hoje ano futuro é `-2` (nada fechado) e o
`saldoInicialJan` é o `saldoFinal[11]` do ano anterior, em cadeia (2028 abre
com o dezembro previsto de 2027). Ano corrente e passados não mudaram.

A passagem do ano saiu do hook para
[`previstoDoAno.ts`](src/components/planejamento/previstoDoAno.ts): o
`usePlanejamento` monta a tela com essas funções, e o dezembro que abre o ano
seguinte sai delas também — uma passagem só. `prova52` (12 invariantes, com
controles: mais despesa em dez/2026 ou mais gasto real em junho movem janeiro
de 2027 pelo mesmo valor).

Consequências na marcação: `finalReal` é sempre falso, e Receitas, Despesas e
Resultado deixaram de carregar a marca de real nas quatro telas. Fica uma regra
só, sem exceção: **itálico = previsto, em pé = real, e só o saldo inicial chega
a ser real.**

**A regra vale também na faixa anual da Grade.** Ela cobre a **janela que se
sustenta**, não o ano inteiro: somar de janeiro por cima de meses ancorados dava
quatro números que não batiam — 17.000 contra 1.000 num cenário medido.

A janela começa no **último mês que abre com saldo real**. Dali para a frente
nada é reancorado, então si[i+1] === sf[i] e a soma telescopa. Sem âncora
nenhuma, ela é o ano inteiro e os rótulos ficam como sempre foram; com âncora,
eles dizem de onde a faixa parte ("Saldo inicial Set/2026", "Receitas Set–Dez").

Quem calcula é `janelaQueFecha` em
[`types.ts`](src/components/planejamento/types.ts). Uma janela de um mês só — ano
inteiro fechado — não vira "Dez–Dez".

**Tentativa descartada, para não repetir:** marcar "Receitas real" / "Despesas
previsto" no card da Grade, mantendo a troca pelo realizado. Rejeitada no mesmo
dia — o problema não era a falta de rótulo, era a tela de planejamento mostrar
realizado onde deveria mostrar plano.

**O horizonte do plano vale nas TRÊS abas do Simulador, não só na Compra.**
"Posso comprar?" sempre respeitou — `parcelasQueOPlanoCobre` desabilita as
parcelas que passam do fim do plano e explica por quê, com link para planejar o
ano seguinte. **"Quitar dívida" e "Meta de poupança" não respeitavam**:
`simularDivida` e `simularMeta` iteram até `meses < 600` — cinquenta anos — sem
nunca olhar `fimDoPlanejamento`. Corrigido em 13/09/2026.

O dano não era a conta da dívida, que é aritmética honesta sobre saldo, parcela
e taxa. Era o `incluirNoPlanejamento`: o laço gravava de `mesAtual` até
dezembro e **calava**. Uma dívida de 24 parcelas começando em setembro gravava
quatro meses e descartava vinte, sem nada na tela — numa tela cujo trabalho é
avisar que o dinheiro vai faltar, 83% da obrigação sumia em silêncio.

Hoje `mesesQueOPlanoCobre` em
[`simulacaoCompra.ts`](src/utils/simulacaoCompra.ts) dá o teto — é o mesmo de
`parcelasQueOPlanoCobre`, sem o deslocamento do cartão, porque parcela de
dívida e depósito de meta saem direto da conta. O resultado continua mostrando
os 24 meses verdadeiros; o que muda é que a tela **diz** quantos cabem, e a
gravação para ali.

A simulação em si não é cortada de propósito: "com essa parcela leva 24 meses"
é exatamente o que o usuário precisa saber, e é aritmética da dívida, não
projeção do plano. Cortar o número esconderia a dívida para proteger o plano.

**Trocar a quantidade recalcula a parcela pelo total** (15/10/2026, pedido
do Guilherme: de 12× para 10× a parcela ficava nos 691,67 e a compra de 8.300
virava 6.916,67). A linha só deixa de acompanhar o total quando a PARCELA é
digitada (`manual`); aí a diferença para o à vista aparece como juro, com a
taxa ao mês embaixo (`taxaMensal`, parcelas a partir de um mês depois). Total
abaixo do à vista aparece como desconto. O campo da parcela guarda o texto
enquanto está em foco — antes "8" virava "8,00" e não dava para digitar 800.

**A aba Compra tem dois modos: "Compra parcelada" e "Gasto mensal"**
(15/10/2026, pedido do Guilherme: "compra fixa, tipo mensalidade"). O
mensal pergunta quanto por mês e por quantos meses (vazio = até o fim do
plano) e roda a MESMA `simularCompra`, com total = mensal × meses; não
oferece "comprar em Nx". No mesmo pedido: a resposta da direita já abre com a
opção À VISTA (a escolhida é derivada, não guardada — editar a linha atualiza
a resposta), e os cartõezinhos mês a mês viraram o gráfico "Seu saldo, antes
e depois" (sem a compra tracejado branco, comprando `#93c5fd`). A tabela de números segue em "Ver os números em detalhe".

**A resposta do Simulador diz se a meta de economia continua de pé**
(15/10/2026, pedido do Guilherme). Régua do Planejamento: o que o PLANO
guarda no mês (`previstoDoAno`, receitas − despesas planejadas) menos a
parcela, contra `objetivos[mês]`, nos meses com meta e com parcela. A parcela
cai onde "incluir no planejamento" a gravaria (no cartão, a partir do mês da
fatura) — incluída, o cartão do mês no Planejamento diz o
mesmo. Regras em [`metaNaSimulacao.ts`](src/utils/metaNaSimulacao.ts); a
frase separa os meses que a compra derruba dos que já estavam abaixo.

**No mesmo dia, mais quatro pedidos dele no Simulador:**
- **Gráfico:** linha amarela "quanto guarda no mês" (eixo da direita, o plano
  menos a parcela) com bolinhas verde/vermelha = acima/abaixo da meta. O
  semáforo saiu dos pontos do saldo: a cor no gráfico fala só da meta.
- **"Quanto deseja guardar por mês?"** substituiu "Quer deixar um dinheiro
  guardado?" (que era piso de SALDO). Começa na meta do mês; valor maior vale,
  menor fica a meta (`max(meta, digitado)`, mês a mês). O "cabe" voltou a ser
  só não ficar no vermelho (piso 0). Saiu o "Mais opções".
- **Data da compra** (campo de data, padrão hoje) e, no cartão, a caixa
  "entra na fatura que fecha em X e vence em Y · N dias para pagar" e o
  **melhor dia para comprar**, o dia seguinte ao próximo fechamento, com
  "Simular nesse dia". Regras em [`melhorDiaCartao.ts`](src/utils/melhorDiaCartao.ts),
  a mesma `mesDaFaturaDaCompra`.
- **"Ver se cabe no meu bolso" saiu** (a resposta já aparece ao lado):
  ficaram **Salvar simulação** e **Vou comprar**. O campo **"De quem?"** (loja)
  e a lista **Simulações salvas** embaixo, agrupada pelo item (sem acento e
  caixa), com "Melhor oferta" = menor total entre as que cabem. Cada salva é
  JULGADA DE NOVO contra o plano de hoje (`avaliarSalva`), nunca pelo veredito
  gravado. "Abrir" recarrega o formulário; salvar com o mesmo item e loja
  atualiza, trocando a loja vira outra. Vou comprar com uma salva aberta usa
  o id dela no item e marca `integrado_planejamento`. Mora em `simulacoes`
  com `tipo: 'compra'`, `fornecedor` e `detalhes` (jsonb, o formulário):
  migração `019_simulacoes_compra.sql`, rodada pelo Guilherme; sem ela,
  salvar avisa que falta ativar. Regras em
  [`simulacoesDeCompra.ts`](src/utils/simulacoesDeCompra.ts).

**Dois gráficos com seletor, e o mês com o ano** (mesmo dia, pedido dele: a
linha da meta no eixo da direita "ficou confusa"). `GraficosDaSimulacao`
tem pílulas "Saldo" | "Quanto guarda" (escolha guardada no aparelho):
Saldo = sem a compra (branco tracejado) × comprando (`#93c5fd`); Quanto
guarda = colunas do que o plano guarda menos a parcela, verdes ou vermelhas
contra a meta do mês, com a meta tracejada amarela (`#fde047`) e o plano sem
a compra tracejado branco, na MESMA escala — o mesmo número do gráfico
"Quanto guarda" do Planejamento. A linha amarela com bolinhas saiu. As
frases da resposta dizem o ano ("dezembro de 2027", `mesEAno`), porque a
simulação atravessa a virada. Na tabela de condições só a linha ESCOLHIDA
tem fundo, traço branco à esquerda e o selo "escolhida"; a recomendada fica
só com o selo "melhor".

**O Simulador terminava acima do Planejamento: dois furos na previsão**
(mesmo dia; dez/2027 dava 76.344,42 contra 68.013,12). Os dois em
`saldoConta.ts`, e valem também para Radar, Início e Lançamentos:
- conta FIXA paga no CARTÃO (assinatura) não era prevista em mês nenhum —
  o laço das fixas só sabe de banco e dinheiro. Hoje entra em
  `faltaVariavelDoMes` como `plano − o que já está nas faturas do mês`, por
  categoria e FORA do envelope do cenário, e na memória como fixa a pagar,
  sem o "Pagar" das contas a vencer;
- categoria com conta de débito EXCLUÍDA (ou apontando para cartão) sumia;
  hoje cai na preferida (`debitoOuPadrao`).
Diferença que continua legítima: o mês corrente, que no Simulador soma o
realizado e no Planejamento só o plano. A do lado do Planejamento foi
corrigida em 02/11/2026 (revisão técnica): com uma categoria homônima do
cartão, `somaCartaoDoAno` lia o sinal da fatura invertido e o `exclCartao`
tirava as categorias de cartão dos totais. Hoje o Planejamento não tem conta
própria para a fatura: toda categoria soma pelo próprio plano, a de cartão e
a homônima também, como no motor da previsão. `prova109`.

**"Quitar dívida" tem "Quitar à vista"** (22/10/2026, pedido do Guilherme:
quitar o financiamento do Civic, 16 × 1.149,72 já no plano, sem saldo hoje).
A pessoa escolhe a dívida (categoria de despesa FIXA e PARCELADA no cadastro, paga no banco por débito automático ou boleto, `ehDividaQuitavel`, 23/10/2026, pedido dele; cartão, dinheiro, PIX e variável ficam fora; com valor
no plano do mês corrente em diante; mesmo dia, Guilherme: "fixas não têm fim,
porque se repetem todos os anos", então fixa mensal não aparece; e só a que JÁ
COMEÇOU: parcela no mês anterior, item "k de N" com k > 1 ou a deste mês paga. Só parcelas EM ABERTO: a deste mês já paga não entra na lista nem na contagem.
"Quantas parcelas faltam?" vem do "k de N" do plano, senão do plano, e é
editável: o Civic tinha o valor repetido até dez/2028 por cópia de ano, 27
meses contra 16 do contrato; quitar zera também os meses além da última) e digita o valor de quitação de HOJE. O juro do contrato
sai desse valor (`taxaImplicita`, tabela Price) e o valor de cada mês seguinte
é estimado por ele ("o banco confirma"): com o valor fixo, quitar mais tarde
aparecia "custando a mais". Sobre a série do Simulador (`serieBaseDoPlano`),
sai o valor no mês e as parcelas dali em diante voltam; o SUGERIDO é o primeiro
mês em que nenhum mês fica negativo (aperto que já existia e não piora não
conta). Mostra o valor no mês, a parcela que deixa de sair, a economia, a meta
de economia dos meses seguintes e o gráfico sem quitar × quitando. "Vou quitar
em [mês]: atualizar o plano" pergunta antes e grava: o mês com o item
"Quitação à vista" (com a parcela, se já paga) e as parcelas seguintes em zero;
"Desfazer" volta o plano. Nada é lançado. A simulação antiga ficou em "Pagar
em parcelas". Regras em [`quitacaoDivida.ts`](src/utils/quitacaoDivida.ts);
`prova95` (49).
"Salvar simulação" (mesmo dia, pedido dele: "somente salva, sem edição") guarda
uma FOTO da consulta em `simulacoes` (`tipo: 'divida'`, `detalhes.modo =
'quitacao'`, sem migração; a lista de "Pagar em parcelas" as ignora). A lista
embaixo marca duas da MESMA dívida (as outras ficam travadas) e abre o
comparativo lado a lado com a diferença; só o "cabe hoje" é julgado de novo.

**"Posso comprar?" compara formas de pagamento, não escolhe uma.** A tela
perguntava "em quantas vezes?" e o usuário escolhia. Mas ninguém chega na loja
com a parcela decidida — chega com as opções que o vendedor ofereceu, e a
dúvida é qual escolher. Implementado em 13/09/2026.

**O juro é SAÍDA, não entrada.** No Brasil ninguém informa a taxa: informa a
parcela, "12× de R$ 179". Pedir a taxa obrigaria o usuário a fazer de cabeça
exatamente a conta que ele veio pedir ajuda para fazer. Ele digita parcela e
quantidade; total e juro embutido saem disso.

**E o juro embutido só existe contra o preço à vista.** Sem linha de
`parcelas === 1` não há âncora, e a coluna vale `null` — travessão na tela.
Inventar uma taxa de referência afirmaria um fundamento que não existe. É a
mesma recusa do "≈" que derrubou a extensão do plano por cópia do último ano.

**A recomendada é a mais barata ENTRE AS QUE CABEM, não a mais barata.** É o
ponto inteiro da tela: à vista costuma ser a mais barata e a que mais aperta.
Recomendar por preço sozinho mandaria a pessoa para o mês que a quebra. Empate
no total desempata pelo maior saldo no pior mês.

Por isso a coluna **Cabe** existe: as outras são custo, e uma tabela só de
custo responde a pergunta errada.

**Linha que excede o horizonte não some — aparece em cinza**, com "fora do
plano" e o link para planejar mais meses. Sumir repetiria o truncamento
silencioso que a Dívida tinha.

**O motor foi partido em dois, e a prova tranca a equivalência.**
`serieBaseDoPlano` calcula a projeção sem compra — a parte cara — e
`simularCompraSobre` julga uma opção em cima dela. `simularCompra` virou um
atalho que chama as duas, com a assinatura pública intacta. O módulo sempre
prometeu que "a série é calculada UMA vez e o resto é aritmética sobre ela",
mas a promessa valia só dentro de uma chamada: comparar seis formas custava
seis projeções do plano inteiro. `prova27` exige que as duas devolvam
resultado idêntico para a mesma entrada.

**Trocar o valor da compra re-semeia só as linhas automáticas.** O que o
usuário digitou fica marcado como `manual` e sobrevive — o que o vendedor
disse é dado real e não pode ser sobrescrito por um palpite de divisão igual.
Apagar o campo também marca manual: quem apagou quis apagar.

**O botão "simular" e o seletor de parcelas saíram.** A tabela calcula ao vivo
e o gesto de escolher é o clique na linha, que abre o fluxo mês a mês embaixo.
Enter abre a recomendada, porque Enter precisa de um alvo e a recomendada é a
resposta que a tela já deu.

Fora do escopo desta rodada, e independentes: valor MENSAL como entrada (o
caso da assinatura de academia, que faz a mesma pergunta da compra com o dado
invertido), persistir a tabela na simulação salva, e custo de oportunidade.

**PENDENTE — unificar as três abas numa só.** Levantado pelo Guilherme em
13/09/2026: *"para mim é a mesma coisa"*. E é: as três perguntam **isso cabe no
meu fluxo até o fim do plano?**. O que muda é só qual dado está na mão.

| Aba | Você sabe | Quer saber |
|---|---|---|
| Posso comprar? | o **total** | cabe? |
| Quitar dívida | saldo + **parcela** | quando acaba, quanto de juro |
| Meta de poupança | objetivo + **quanto guarda** | quando chego |

As três são um compromisso mensal de N meses contra a projeção. A evidência de
que a separação é artificial: a aba Compra tem o motor bom — série base,
veredito, pior mês, adiar, esticar, teto do plano — e as outras duas têm um
`while (meses < 600)` que precisou de remendo em 13/09. Duas filosofias no
mesmo menu, e a boa serve um terço dos casos.

Unificar cai bem também no caso da assinatura de academia, que hoje não cabe
em aba nenhuma. **Mas é reescrita de tela**, não ajuste: são 750 linhas com
três formulários, três gráficos e três conjuntos de cards. Desenhar antes de
fazer, como no Modo Descoberta.

**A integração no planejamento: o Simulador entra como ITEM de uma categoria.**
Feito em 06/10/2026, sobre os itens do plano — nas três abas. "Posso comprar?"
ganhou "Vou comprar — incluir no planejamento"; Dívida e Meta trocaram o
"Incluir" antigo pelo mesmo caminho. Regras em
[`simuladorNoPlano.ts`](src/utils/simuladorNoPlano.ts), janela em
`IncluirNoPlano.tsx`:

1. Escolher uma categoria de despesa EXISTENTE e ativa (sem as do cartão e sem
   a transferência). O que foi comprado vai na **descrição do item**, nunca na
   `descricao` do `PlanoCat`, que é a VARIANTE — "Bicicleta" ali criaria
   `Lazer · Bicicleta` como categoria separada.
2. **Somar, nunca substituir**: o que já estava planejado no mês vira o primeiro
   item (id `base-…`) e a parcela entra ao lado, "Bicicleta · 1 de 6".
3. **Desfazer é subtrair** (`desfazerNoPlano`): o mês perde exatamente o que a
   simulação somou; se só sobrar o item `base-`, o detalhe some e fica o total.
   Funciona mesmo se alguém mexeu no valor depois — subtrai e tira o detalhe.

**Não há registro à parte.** "No seu planejamento", no topo do Simulador, é lido
dos itens com `simulacaoId` (`integracoesNoPlano`); a coluna `simulacoes` não
mudou. Dívida/meta já salva empresta o id da linha, e o Desfazer desmarca o
`integrado_planejamento` dela.

Parcelas da compra caem a partir do mês em que sai a PRIMEIRA parcela: no
débito, o mês da compra; no cartão, o mês em que vence a fatura que recebe a
compra (`primeiroMesDoParcelamento` → `mesDoGastoNoCartao`, a regra do
realizado). Corrigido em 15/10/2026, pedido do Guilherme: com o XP aberto e
fatura em novembro, a janela dizia "out/2026 a jul/2027" e a simulação cobrava
outubro. A nota antiga ("mês da compra, sem o deslocamento do cartão") estava
errada: o realizado conta a compra no cartão no mês da fatura, então o plano
ficava num mês e o gasto no seguinte. Atravessa a virada do ano; mês de ano
sem plano fica de fora e a janela avisa antes.

Ferramentas do plano não espalham a compra: "copiar mês/ano" leva só os itens
próprios (`paraCopiar`) e o reajuste % não toca item do Simulador
(`reajustarItens`). `prova46` (22 invariantes).

Fica sem tratamento: linhas criadas pelo "Incluir" ANTIGO (nome da dívida, sem
categoria, `t: 'Outros'`) continuam no plano de quem usou — somam no total do
Planejamento e não aparecem no Radar nem em "No seu planejamento".

Categoria que ainda não existe ficou fora por decisão do Guilherme; quando
chegar, `montarCategoria` do Modo Descoberta já cria a partir de um campo só.

**No Simulador o azul é o CARD do formulário, e os campos dentro dele é que
são brancos.** A página segue clara. Decidido pelo Guilherme em 13/09/2026,
depois de eu inverter duas vezes: primeiro pintei a página, depois o contêiner.

O card azul é um estilo À PARTE (`cardAzul`), e não o `card` compartilhado —
aquele também veste a Resposta, o estado sem plano e a caixa de aviso, três
blocos escritos para fundo claro. Pintar o compartilhado quebraria os três de
uma vez, e o `tsc` não acusaria nada.

A aba Compra é a única que usa a largura toda — 1180px, contra 720 das outras
duas.

**As abas são pílulas, como o seletor de visão do Planejamento** — e a pílula
resolve o contraste sozinha: ela carrega o próprio fundo claro, então o texto
não é medido contra o azul do quadro. Foi isso que devolveu a cor por aba, que
em texto direto sobre azul teria de virar tom pastel.

Uma diferença do Planejamento, de propósito: lá a pílula inativa usa
`COR.textoSuave` sobre `#f1f5f9`, que dá **4,34:1 e reprova**. No Simulador é
`#475569`, 6,92:1. Ativas: azul sobre `#eff6ff` 5,68:1, vermelho `#b91c1c`
sobre `#fef2f2` 5,91:1, verde `#15803d` sobre `#f0fdf4` 4,79:1.

Fica anotado que o Planejamento tem o mesmo par reprovando, e não foi tocado
nesta rodada.

A largura tem motivo: a Compra tem uma tabela de seis colunas **mais** o fluxo
mês a mês, e os dois lado a lado é o que faz a comparação valer — editar uma
parcela e ver o mês reagir sem sair do lugar. A resposta fica `sticky` à
direita. Dívida e Meta seguem em 720 porque são formulário de uma coluna, e
esticar só afastaria o rótulo do campo.

As duas colunas existem **desde o começo**, com um convite no lugar da
resposta. Aparecer só depois do primeiro clique faria a tabela encolher e
refluir no meio do uso.

**O gradiente termina em `#1e40af`, e isso não é escolha estética.** A regra
diz que nenhum fundo azul que carregue valor colorido pode ser mais claro que
`#1e40af`, e a aba ativa é colorida por tipo. Medido sobre `#1a56db`: o verde
da Meta dá **4,40:1** e o vermelho da Dívida **4,27:1** — os dois reprovam.
Sobre `#1e40af` dão 6,21:1 e 6,03:1.

Por isso a aba ativa usa a paleta de fundo ESCURO — `#fff`, `#fecaca`,
`#86efac` — e não `COR.azul` / `COR.vermelho` / `COR.verde`, que sumiriam ou
reprovariam. Inativa em `rgba(255,255,255,.85)`, 4,92:1.

O conteúdo todo vive em caixas brancas com texto escuro, então `card`,
`inputSt` e `labelSt` não foram tocados: o azul é só o palco.

**O Simulador parte do saldo PREVISTO do mês corrente, não do saldo de hoje.**
A série de `serieBase` chamava `saldoTotalNoFim` sem `comoAbertura`, e para o mês
corrente isso devolve o realizado. O primeiro ponto ignorava tudo que ainda
falta pagar no mês — e é ali que cai a primeira parcela. Medido: 4.800 contra
4.000, com uma conta de 800 em aberto. Corrigido em 10/09/2026.

Do segundo mês em diante a opção não muda nada: mês futuro projeta dos dois
jeitos. O defeito valia num mês e não nos outros, que é o pior formato para uma
tela cujo trabalho é avisar que o dinheiro vai faltar.

**Quatro telas respondem "com quanto termino o mês", e é de propósito:**

| Tela | Pergunta | Fonte |
|---|---|---|
| Lançamentos | com quanto ESTA conta termina | `cascataDoMes` |
| Radar | com quanto TUDO termina | `saldoTotalNoFim({comoAbertura:true})` |
| Planejamento | se o plano se cumprir | `calcSaldos` |
| Simulador | e se eu comprar em 6× | `serieBase` + parcelas |

**A série do saldo previsto é UMA passagem** (20/10/2026, Início lenta,
relato do Guilherme). `serieBase` chamava `saldoTotalNoFim` mês a mês, e cada
chamada refazia a projeção desde o mês corrente: 15 meses de plano eram 120
projeções de mês. Hoje é `saldosPrevistosEmSerie`, o mesmo laço, idêntico bit
a bit a `saldoTotalNoFim({comoAbertura})` em cada ponto. E a parte de
`faltaVariavelDoMes` que é do mês (`rateioDoMes`) é calculada uma vez por
`projecaoDoMes`, não uma por conta. Medido numa conta de teste com 3 bancos,
2 cartões e 12 meses de histórico: a série caiu de 208 para 26 ms; nenhum
número mudou (2.151 comparações contra a versão anterior). Função nova que
precise do previsto de vários meses usa a série, nunca `saldoTotalNoFim` num
laço. O build separa as bibliotecas (`bibliotecas-*.js`, `vite.config.ts`):
a cada publicação só o código do app é baixado de novo.

**A tela Início não calcula número nenhum: lê as funções do Radar.** Feito em
26/09/2026 (fase 0 dos indicadores). Ela somava só o extrato — sem fixa, sem
compra no cartão, sem a carteira, com transferência entre contas contada como
receita e despesa —, e o saldo partia do saldo de **cadastro** da conta,
ignorando todo mês anterior e toda conciliação. Na `prova31`, o mesmo
setembro dava receitas 700 / despesas 1.060 / saldo 1.140 na Início, contra
5.300 / 2.390 / 5.640 no Radar.

Hoje: saldo = `saldoBancosEDinheiro` (o "Saldo atual" do Radar); receitas,
despesas e planejado = `totaisDoMes` de
[`evolucaoCalcs.ts`](src/components/acompanhamento/evolucaoCalcs.ts), extraída
do Radar sem mover um bit — a prova compara com o cálculo inline antigo por
`===`. "Maiores despesas" sai das `linhas` da mesma passagem, por (nome,
variante). Indicador novo na Início parte daqui, nunca de uma soma própria.

**Fase 1 dos indicadores: três números que já existiam, e nenhuma conta nova.**
Só no mês corrente — mês fechado já tem o número final, que é o próprio saldo.

- **Saldo final previsto**: quarto cartão, `memoriaDoRadar().fechamento`, no
  cenário escolhido. Clicado, abre a MESMA `MemoriaSaldo` do Radar, com os
  botões de cenário.
- **Falta receber**: subtítulo do cartão de Receitas, `entradasPrevistas +
  receitasAReceber` da mesma memória — as duas linhas de receita prevista.
- **Pior mês à frente**: faixa vermelha que só aparece quando algum mês até o
  fim do plano fica negativo. Sai de `serieBaseDoPlano`, a série do Simulador,
  por `piorMesDaSerie` em [`simulacaoCompra.ts`](src/utils/simulacaoCompra.ts).
  Diz o PRIMEIRO mês negativo — onde agir — e o pior, quando é outro.

A `prova32` exige que o cartão e o primeiro ponto da série sejam o mesmo número
(`===`, e `=== saldoTotalNoFim`), nos três cenários, e tem controle negativo:
sem o gasto que afunda novembro, a faixa não aparece.

Os saldos dos cartões passaram a verde/vermelho (`RADAR_COR_AZUL`), como no
Radar e em Lançamentos.

**O gráfico "Evolução do saldo" emenda três funções, e não faz conta.** Pedido
do Guilherme em 26/09/2026: comparar os meses passados com a projeção. Linha
cheia no passado, tracejada do mês corrente em diante, com "hoje" marcado e a
linha do zero em vermelho.

| trecho | fonte | é o mesmo número que |
|---|---|---|
| meses passados | `saldoBancosEDinheiro` — fechamento real | o saldo inicial do mês seguinte no Radar |
| mês corrente | `saldoTotalNoFim({comoAbertura})` | o cartão "Saldo final previsto" |
| meses futuros | `serieBaseDoPlano` | o aviso de pior mês e o Simulador |

Quem monta é `evolucaoDoSaldo` em [`evolucaoSaldo.ts`](src/utils/evolucaoSaldo.ts).
O passado começa no **primeiro mês com registro**, até seis meses atrás: antes
dele o saldo é só o de cadastro repetido, e uma linha reta ali leria como
"nada mudou" quando a verdade é "não havia app". Sem plano, o gráfico mostra o
passado e o previsto do mês corrente, e diz que a previsão segue com um plano.
A `prova33` confere as três emendas por `===` nos três cenários.

O `ResponsiveContainer` do recharts não desenha fora do navegador — a
renderização estática sai vazia. Para ver o gráfico sem login, empacotar o
componente com `rolldown` numa pasta ignorada e servir com `vite preview`.

**"Contas dos próximos 7 dias" são as linhas da memória de cálculo, filtradas
pelo vencimento.** Feito em 26/09/2026. Não há contagem própria: a lista sai de
`detalharPrevisto` — "Despesas fixas a pagar" e "Fatura do cartão", as mesmas
que o saldo final previsto desconta —, por `contasAVencer` em
[`contasAVencer.ts`](src/utils/contasAVencer.ts). Herda todas as regras de lá
sem repetir nenhuma: confirmada não entra, sem plano não entra, inativa não
entra, fatura só com valor lançado e sem pagamento confirmado.

Para isso as linhas de fixa e fatura do motor ganharam `id` e `dia` —
informativos, nenhum total os lê; a `prova28` segue com 534 invariantes contra
a versão anterior. O dia é a regra de Lançamentos (dia movido no mês → dia útil
se automático → cadastro), que saiu de `NleShared` para
[`diaDaFixa.ts`](src/utils/diaDaFixa.ts); `NleShared` reexporta, e Lançamentos
não mudou de import.

A janela pode atravessar o mês (28/09 a 04/10), então o detalhe é pedido até o
mês do último dia. **Vencida no mês corrente e não paga aparece primeiro, como
atrasada** — é a regra "fixa vencida é atrasada, não inexistente". A `prova34`
cobre atrasada, dia útil caindo fora da janela, dia movido, confirmada, inativa,
sem plano, fatura paga e fatura em aberto, e tem controle negativo: tudo pago,
lista vazia.

**A Início mostra meses FUTUROS, até o fim do plano.** Pedido do Guilherme em
27/09/2026: "e se eu quiser olhar o próximo mês? já me preparar para o
futuro?". Sem plano, o seletor para no mês corrente, como antes.

Num mês futuro a tela é só previsão: um aviso diz isso e oferece "Voltar para
hoje"; a bússola, "Maiores despesas" e "Últimas movimentações" somem, porque
julgam o que aconteceu. Ficam quatro cartões, a memória de cálculo do mês, a
lista de contas do mês inteiro, o aviso de pior mês e o gráfico, com o mês
escolhido marcado por um anel.

Os quatro números saem de `previsaoDoMes` em
[`previsaoDoMes.ts`](src/utils/previsaoDoMes.ts), sem conta nova:

| cartão | fonte |
|---|---|
| Saldo inicial previsto | `saldoTotalNoFim(mês anterior, comoAbertura)` — o final previsto do anterior |
| Receitas / Despesas previstas | o já lançado no mês + as linhas previstas **daquele mês** de `detalharPrevisto` |
| Saldo final previsto | `detalharPrevisto(mês).valor` — o ponto do gráfico |

E fecha: **inicial + receitas − despesas = final**. A memória é a mesma
`MemoriaSaldo`, com as linhas só do mês; a do Radar, num mês futuro,
acumularia tudo desde hoje. Ela ganhou `rotuloAbertura`, opcional: na Início
futura a primeira linha diz "Saldo inicial previsto"; sem ele, Lançamentos e
Radar ficam como estavam.

**Receitas e despesas previstas NÃO são os totais do Planejamento**, e o
cartão diz isso ("nas contas · plano R$ X"). São o dinheiro previsto entrando
e saindo das contas: a compra no cartão sai no mês em que a fatura vence, e o
que já foi gasto conta — a compra de setembro que vence em outubro abate a
variável de outubro, pela regra do realizado.

A lista do mês é `contasDoMes`, a mesma passagem de `contasAVencer` com a
janela do mês inteiro e sem atrasadas. A `prova35` (97 invariantes) exige,
por mês e cenário: a identidade dos quatro números, que as linhas da memória
fechem no final, final `===` `saldoTotalNoFim` e `===` o ponto do gráfico,
inicial `===` final do mês anterior, a lista somando as fixas a pagar e a
fatura da memória, e — no mês corrente — `previsaoDoMes` igual à
`memoriaDoRadar` campo a campo.

**Com plano no mês, "Maiores despesas" vira "Categorias estouradas".** Feito
em 27/09/2026. As três categorias de despesa que mais passaram do plano, em
reais. As linhas são as de `totaisDoMes` — as mesmas do Radar, por (nome,
variante) — e o excesso é o **"Estourou" da linha de categoria do Radar**:
realizado − previsto, sempre que passa. Por isso a compra no cartão conta, e
100,40 de 100 entra (estourou 0,40), mesmo o percentual arredondado dizendo
100%. Quem calcula é `categoriasEstouradas` em
[`categoriasEstouradas.ts`](src/utils/categoriasEstouradas.ts).

**Gasto sem plano entra, marcado "fora do plano"** — o Radar também diz
"Estourou" nele, e categoria inativa com gasto cai em "Outras" como lá.

A barra mostra o TAMANHO do estouro — plano em cinza, excesso em vermelho, na
escala do realizado. Uma barra de percentual ficaria cheia em todas.

Quando nada estourou, o quadro diz isso e mostra as **mais perto do limite**
(`maisPertoDoLimite`), nas cores claras do Radar. **Conta fixa fica fora** dessa
lista: paga em 100% ela é "✓ Pago" no Radar, não "no limite". Sem plano no mês,
volta "Maiores despesas", que já soma por (nome, variante) desde a fase 0.

A `prova36` confere, contra a linha como o Radar a monta (`buildAllCats` +
`pickReal`), que o excesso é o mesmo número; que a compra no cartão conta;
que variantes não se somam; que fixa paga no valor não estoura; e tem controle
negativo: sem estouro, lista vazia.

**"Ritmo do mês": quanto da variável foi gasto contra quanto do mês passou.**
Feito em 27/09/2026, só no mês corrente e com plano. Avisa ANTES de estourar;
"Categorias estouradas" mostra o que já passou. Quem calcula é `ritmoDoMes` em
[`ritmoDoMes.ts`](src/utils/ritmoDoMes.ts), sobre as linhas de `totaisDoMes`.

- **Só a variável.** Conta fixa cai inteira no dia dela; contá-la faria o mês
  parecer adiantado no dia do aluguel e atrasado no resto. Fixa é o que o
  cadastro diz (`cadastroDaLinha`, a busca do Radar, agora em `evolucaoCalcs`).
  Gasto sem plano entra no gasto.
- **O que sobra é no TOTAL** — planejado − gasto da variável inteira, dividido
  pelos dias que faltam contando hoje. É o envelope único, não a soma dos
  "Disponível" por categoria, que ignora quem estourou.
- **Estados:** passou (gasto acima do planejado no total), acelerado (dentro,
  mas mais de 10 pontos à frente do mês) e no ritmo. Os 10 pontos são folga
  para a vida real: um mês não se gasta em linha reta. Cores da paleta clara
  do Radar: verde, verde-claro e vermelho — dentro do plano é verde.

Duas barras na mesma escala, mês e gasto, uma embaixo da outra: a comparação é
o desenho. Passou por pouco (100,15%) mostra uma casa decimal, para não
aparecer "100%" ao lado de "Passou do plano". A `prova37` confere planejado e
gasto contra as linhas do Radar sem as fixas, a fronteira dos 10 pontos, o
último dia, o estouro compensado no total e o controle negativo (sem variável
planejada, sem quadro).

**O aviso "Você está gastando mais rápido que o mês" SAIU** (02/11/2026,
escolha do Guilherme num card). A compra no cartão conta no mês em que a
fatura VENCE, então no dia 2 a variável já chegava quase cheia ("90% da
variável em 7% do mês") e o aviso disparava todo começo de mês, sem ajudar
a decidir. `ritmoDoMes` fica (o Norte e o `resumoDoMes` leem); nenhuma tela
mostra mais o estado "acelerado". As notas sobre o ritmo como aviso são
histórico.

**O motivo de passar do plano é anotado NA HORA, e a Revisão mensal abre
com ele.** Pedido do Guilherme em 11/10/2026: "fui usar [a Revisão mensal] e
esqueci o motivo de ter passado do plano". No mês corrente, toda categoria de
despesa que passou do plano com desvio acima de `desvioMinPerc` (o MESMO corte
da Revisão) pede o motivo: faixa azul "X passou do plano: por quê? · Anotar
motivo" no Radar (computador e celular), linha no pé de "Passou do plano" na
Bússola, e o botão do aviso "passou" da Início vira "Anotar o motivo" enquanto
houver categoria sem motivo. Regras em
[`motivoDoEstouro.ts`](src/utils/motivoDoEstouro.ts), sobre
`categoriasEstouradas` — nenhum número novo.

- Grava em `licoes_aprendidas`, a tabela da Revisão, sem migração:
  `categoria_nome` é o rótulo da linha do Radar ("Academia · Martin") e
  `acao_tomada` nula quer dizer "anotado, ainda não revisado". Texto apagado
  apaga a linha não revisada. Por login, como a Revisão sempre gravou.
- A Revisão mensal preenche "O que aconteceu?" e o tipo do evento com o motivo
  ("· anotado durante o mês") e, ao salvar, ATUALIZA a linha em vez de criar
  outra. Ela também passou a gravar o rótulo com a variante.
- Não é alerta no LANÇAMENTO (decisão de 06/10 continua): é um convite no
  Radar, na Início e na Bússola, e não mexe no plano.
- **Dá para dispensar** (pedido do Guilherme em 12/10/2026, também dentro da janela do motivo, no lugar do "Agora não": "às vezes o
  usuário não quer usar"). Faixa do Radar e linha da Bússola têm "Lembrar
  depois" (some até amanhã, neste aparelho, localStorage) e "Fechar" (as
  categorias pendentes naquele momento não pedem mais motivo NESTE mês;
  guardado na conta por `vistoNaConta`, chave `motivo-fechado:AAAA-MM:<rótulo>`).
  Categoria que passar depois pede de novo. O botão "Anotar o motivo" da Início
  lê o mesmo `texto` e volta a ser o do aviso. Regra em `useLembreteMotivo`.
- `prova70` (14 invariantes): o corte, meio centavo, sem plano, casar pela
  variante, motivo em branco não conta, e o controle "tudo anotado, sem aviso".

**Resumo mensal e Análises removidos** (11/10/2026, pedidos do Guilherme:
"telas que não fazem mais sentido" e, no mesmo dia, "pode retirar a tela
análise"). O Resumo mensal repetia o Radar com conta própria — o saldo de cada
conta partia do saldo de CADASTRO e somava só o mês, a transferência contava
como receita e despesa. `/resumo-mensal` e `/analises` caem em
`/revisaomensal`. O que só elas tinham foi para onde já é lido:

- **Patrimônio**: saiu de vez. Passou umas horas na Início e o Guilherme
  pediu para tirar: "já tem essa informação no Início e no Radar" (saldo de
  hoje e saldo por conta). O "Quer ver em detalhe?" da Início saiu junto.
- **Mês a mês / Por categoria** e **Precisão do plano** → Revisão mensal,
  embaixo da revisão do mês (era o próximo passo registrado na Precisão).
- O resto já estava em outro lugar e saiu: Ritmo e Estouradas (Radar, Bússola),
  Últimas movimentações (Lançamentos), Metas e dívidas (Simulador), Aurix
  (tela própria). No Norte, o botão `[[analises]]` virou `[[revisao]]`.

**A Revisão mensal SAIU em 19/10/2026** (Guilherme: "pode excluir o
revisão mensal"; antes, no mesmo dia, ela tinha virado "Como foi o mês" e
ele achou que repetia o Radar). `/revisaomensal`, `/analises` e
`/resumo-mensal` caem no `/radar`; saiu do menu, da folha do celular, do
guia do primeiro acesso, do "?" e do botão `[[revisao]]` do Norte.
`PlanRevisao.tsx`, `RevisaoMensal.tsx` e os quadros que só ela mostrava
(`ComparativoMensal`, `CategoriasMesAMes`, `PrecisaoCard`) foram apagados.
Mês a mês e Precisão do plano não aparecem mais em tela nenhuma;
`comparativoMensal` e `precisaoDoPlano` ficam, porque o contexto do Norte
os lê. No mesmo dia saiu também o PEDIDO DE MOTIVO (Guilherme: "ninguém vai
preencher; a revisão anual já mostra e sugere com base no mês do ano
passado"): a faixa do Radar (computador e celular), a linha da Bússola e
da Início, a janela e `motivoDoEstouro.ts`. O que já está gravado em
`licoes_aprendidas` fica no banco, sem tela que leia; renomear categoria
não o atualiza mais. As notas sobre o motivo acima são histórico. A aba "Total" de Lançamentos não foi tocada (tela congelada).
As menções a Revisão mensal e a Análises acima e abaixo são histórico.

**"Posso comprar?" virou o Simulador** (mesmo dia, escolha do Guilherme no
card: "Só o Simulador"). A tela do celular repetia a aba Compra — a mesma
`simularCompra` e a mesma `Resposta` —, e o "Mais" listava as duas.
`/posso-comprar` cai em `/simulacao` (aba Compra é a padrão); o atalho da
Bússola, o botão `[[posso-comprar]]` do Norte e o atalho do PWA mantêm o nome
"Posso comprar?" e abrem o Simulador. Dívida e meta seguem no celular.

**A Início enxuta: a resposta, o que pede atenção, um gráfico e a porta para
Análises.** Decidido pelo Guilherme em 06/10/2026, sobre um modelo em HTML:
"o início está uma tela cheia de número, e falando de forma comercial isso
não vende". **Substitui a ordem em oito blocos descrita logo abaixo**, que fica
como histórico.

1. **Hero** — "Outubro termina com R$ X" (fechado: "terminou"; futuro: "deve
   terminar") e a folga da variável: "Ainda dá para gastar R$ Y · até o dia 31
   · R$ Z por dia" — o `sobra` de `ritmoDoMes`, o mesmo da frase do Radar.
   Passou: quanto passou, em `#fecaca`. Apoio: só "Hoje no banco"; "ainda
   saem / entram" moram no "como cheguei nesse número". Status no mês
   corrente fala com a pessoa — "Você está dentro do plano", e NÃO "no azul":
   ele mede despesa contra plano, não saldo, e "no azul" contradiria um saldo
   previsto negativo logo abaixo.
2. **Pede sua atenção** — no máximo 3 avisos, uma frase e um botão, por
   `avisosDoMes` em [`avisosDoMes.ts`](src/utils/avisosDoMes.ts): contas a
   vencer → grupo que passou do plano (`gruposQuePassaram`, o total do
   cabeçalho do Radar) → primeiro mês negativo À FRENTE → ritmo acelerado. O
   "passou" do ritmo não vira aviso: o hero já diz. Sem nenhum, "Tudo em dia ✓".
   "Ver contas" abre a lista ali mesmo. `prova43` (10 invariantes).
3. **Um gráfico só** — "Evolução do saldo mensal" (era "Para onde o seu saldo está indo" até 20/10/2026, pedido do Guilherme: "meio sem sentido").
4. **"Quer ver em detalhe?"** — quatro botões para `/analises#âncora`.

Saíram para **Análises** (`/analises`, menu "Todo mês"), sem reescrever
nada: o mês até agora (Ritmo, Estouradas ou Maiores despesas), Mês a mês com
"Por categoria", Precisão do plano, Últimas movimentações, Metas e dívidas, e
o Aurix. Sempre o mês de HOJE. Os três cartões (saldo, receitas, despesas)
saíram de vez: o Radar já os mostra. As duas telas leem o mês pela mesma
passagem, `useMesDaInicio`.

**A Início tem uma ordem, e o topo é a resposta.** Briefing "Hierarquia e
comparativo na tela Início", onda 1, validada pelo Guilherme em 27/09/2026:

1. **Hero** (`components/inicio/HeroSaldo`) — absorve a bússola e o cartão
   "Saldo final previsto". Linha de status (ponto + frase, o MESMO
   `compassStatus` de antes), o saldo previsto em 54px, e o apoio
   "hoje · ainda saem · ainda entram · como cheguei nesse número". O link abre
   a `MemoriaSaldo` colada embaixo. Sparkline de fundo = a série do gráfico.
2. **Três cartões, sempre três** — a tela não muda de largura entre meses.
3. **Ritmo do mês**, largura total: as duas barras alinhadas são o desenho.
4. **Contas a vencer | Passou do plano**, lado a lado.
5. (onda 3: comparativo previsto × realizado)
6. **Evolução do saldo.**
7. **Metas e dívidas | Últimas movimentações.**
8. **Aurix**, faixa de uma linha no fim: gamificação não pode pesar o mesmo
   que uma conta vencida.

**"Ainda saem" é a soma das linhas de saída da memória**, por
`saidasPrevistasDaMemoria` em [`previsaoDoMes.ts`](src/utils/previsaoDoMes.ts)
— e "ainda entram" por `entradasPrevistasDaMemoria`. A previsão do mês futuro
usa as mesmas duas. Por isso: **hoje + ainda entram − ainda saem = previsto**,
e abrir o cálculo mostra linhas que somam o valor de cima.

Fora do briefing, decidido na validação: mês FECHADO mostra "Saldo em 31 de
agosto" com o verbo no passado ("fechou no azul") e "abriu com"; o primeiro
cartão vira "Saldo inicial", para não repetir o hero. Mês FUTURO não tem linha
de status — ela julga o que aconteceu — e o apoio é "abre com · saem · entram".
Saldo negativo no hero em `#fecaca` (4,6).

**Saíram, a pedido:** a "Dica contextual" (💡) — a mensagem do Ritmo já
orienta, e duas orientações competiam —, e, junto com a bússola, a linha
"🎯 Seu objetivo" com o botão "Usar simulador". O objetivo volta no passo
"destaque por objetivo" dos indicadores.

**O pior mês à frente virou ponto no gráfico** (onda 2, 29/09/2026). A faixa
vermelha saiu; o PRIMEIRO mês negativo e o PIOR, quando é outro, viram pontos
vermelhos rotulados com o valor em "Evolução do saldo", e o mês fica vermelho
no eixo. Os dois vêm de `piorMesDaSerie`, sem conta nova. O `aria-label` do
gráfico diz mês e valor — a informação não fica só na cor.

- O gráfico vai até o **fim do plano**, não 12 meses: senão um mês negativo
  além disso não teria onde ser marcado.
- A linha do zero ficou como era (tracejado `#b91c1c`): o `#fca5a5` do mockup
  dá 1,9 no branco, abaixo do 3:1 de gráfico.
- **No recharts 3 os pontos da linha ficam numa camada ACIMA dos
  `ReferenceDot`**, qualquer que seja a ordem no JSX. O ponto vazado cobria o
  marco; a linha não desenha ponto comum nos meses marcados.
- Marcos em meses vizinhos: o valor do primeiro vai à esquerda do ponto, para
  os rótulos não se atropelarem no celular. Marco no último mês abre margem à
  direita. Valor sem centavos, como no mockup; o exato está no tooltip.
- Saiu junto o botão "Ver o plano →" da faixa.

**Comparativo previsto × realizado, mês a mês** (onda 3, 29/09/2026). Barras
agrupadas — receita e despesa por mês, ancoradas no zero —, com o previsto
num traço, e o "Sobrou / Faltou" de cada mês embaixo. Barra e não linha: a
pergunta é DENTRO do mês (ganhei mais do que gastei?); tendência é o gráfico
de saldo. Fica entre "O que pede ação" e "Evolução do saldo".

- `comparativoMensal` em [`comparativoMensal.ts`](src/utils/comparativoMensal.ts)
  não soma nada: por mês, as MESMAS `construirRealizadoMes` + `totaisDoMes` do
  bloco do mês da Início. O plano é resolvido **por mês** (a janela atravessa
  o ano), e a janela começa no primeiro registro (`primeiroMesComRegistro`,
  agora exportada de `evolucaoSaldo.ts`, a mesma do gráfico de saldo).
- Cores no branco: `#15803d` (5,02) e `#b91c1c` (6,47). **Nunca**
  `COR.barraVerde` / `barraVermelha` no branco: 1,74 e 2,77 — são tons do
  azul-escuro, e o aviso agora está em `cores.ts`.
- O traço do previsto é `#0f172a` com anel branco: nenhum tom escuro passa 3:1
  sobre o vermelho (2,76); o anel resolve e as pontas caem no branco (17,85).
- Aparece com **dois meses ou mais** de histórico e **não em mês futuro**; a
  janela é sempre "até hoje", qualquer que seja o mês exibido. No celular o
  resultado sai sem "R$" (a coluna tem ~45px); tooltip e `aria-label` da
  coluna trazem o valor completo.
- A `prova38` exige o mês corrente `===` ao cálculo da Início, cada mês com o
  plano do seu ano (controle: mudar só 2025 muda só os meses de 2025), a
  janela nunca antes do primeiro registro, e lista vazia sem registro.

**Precisão do plano: dá para confiar no próprio plano?** (onda 4, 03/10/2026).
Cartão na Início, depois do comparativo: em média quanto as despesas (e as
receitas) fecharam acima ou abaixo do plano nos meses FECHADOS, a tendência,
e as três categorias que mais erram em reais.

- `precisaoDoPlano` em [`precisaoDoPlano.ts`](src/utils/precisaoDoPlano.ts) só
  agrega o comparativo: `MesComparado` ganhou `linhasSaida` / `linhasEntrada`,
  da MESMA passagem que soma os totais. Nenhum realizado é recalculado.
- Só meses fechados; mínimo de 3, senão `null` e o cartão some. Titular =
  `(Σ real − Σ prev) / Σ prev`; categoria = média(real) − média(prev),
  **ordenada em reais** (como as Estouradas). Sistemático = contagem ("estourou
  em 5 de 6"), não desvio-padrão. Categoria conta só nos meses em que tem
  plano; sem plano fica fora.
- Tendência (4 meses ou mais): metade antiga contra a recente, pelo TAMANHO do
  erro — de −12% para +5% é melhorar; limiar de 1 ponto; ímpar deixa o mês do
  meio de fora. `receitasPerc` é `null` sem receita planejada.
- Barra divergente com centro em "plano certo": `#b91c1c` gastou mais, `#1a56db`
  gastou menos. **Sem verde para gastou menos** — abaixo do plano também é erro
  de planejamento. Erro < 3% vira elogio e a lista some. O rodapé "mexeria R$ X"
  é a soma COM SINAL dos desvios listados.
- Janela: a mesma do comparativo (6 meses com o corrente, até 5 fechados).
- `prova39` (20 invariantes): parcial nunca entra (controle), 2 meses = null,
  titular à mão, ordenação em reais, categoria que falta em meses, sem plano
  fora, tendência nos limites, e plano perfeito → 0% e lista vazia.

Próximo passo registrado no briefing, não feito: levar o mesmo cartão para a
**Revisão Mensal**, onde ver que uma categoria erra todo mês muda a decisão de
"justificar o desvio" para "corrigir o plano". Casar pela `cadastroDaLinha`.

**"Por categoria": planejado × realizado de cada categoria, mês a mês.**
Pedido do Guilherme em 06/10/2026 — o que faltava era ver a MESMA categoria ao
longo dos meses. É uma aba do quadro "Receitas e despesas contra o plano"
(Total | Por categoria), e não uma tela nova: a janela é a mesma.

- `categoriasMesAMes` em [`categoriasMesAMes.ts`](src/utils/categoriasMesAMes.ts)
  não soma nada: as células são as `linhasSaida` / `linhasEntrada` de cada
  `MesComparado`, as linhas do Radar daquele mês. Grupo = soma das categorias.
- Ordem do Radar: grupos alfabéticos, "Outras" no fim; a categoria fica no
  grupo do mês mais recente. Linha sem plano e sem gasto na janela inteira some.
- Célula: realizado em destaque, "de X" embaixo, cor da faixa do Radar no
  claro; estouro com fundo `#fef2f2`. Fixa paga com ✓ (`ehFixaPaga`); grupo só
  com ✓ quando todas as linhas com valor são fixas pagas. Mês em curso neutro,
  salvo despesa que já passou.
- Média: as regras da Precisão do plano — só fechados, só meses com plano,
  mínimo 3. A `prova42` (33 invariantes) exige o mesmo desvio e a mesma
  contagem que `precisaoDoPlano`, grupo === soma das categorias e total do mês
  === despesas do comparativo.
- Celular: rola para o lado com o nome preso. O título "Despesas/Receitas" é
  sticky no TEXTO, não na célula — célula com colSpan rola inteira.

**Um mês ABRE com o fechamento do anterior, e é uma função só.**
`saldoRealizadoConta` responde isso para banco e para dinheiro, e as duas telas
chamam ela: o Radar por `detalharMes` / `saldoBancosEDinheiro`, Lançamentos por
`aberturaDe`. Resolvido em 10/09/2026.

Antes Lançamentos tinha o `acumuladoAte`, que partia do saldo de **cadastro** da
conta e reacumulava tudo desde então, sem nunca ler o saldo informado na
conciliação. Com uma conciliação de diferença as duas telas mostravam a mesma
conta com números diferentes — 4.300 num cenário medido — e o saldo final
previsto saía torto pelo mesmo tanto, para mais ou para menos conforme o que
tinha faltado lançar.

**A conciliação do mês EXIBIDO fica de fora, de propósito.** A caixa mostra
"informado − calculado"; se o calculado virasse o informado, a diferença daria
zero para sempre e a caixa viraria enfeite. Mês passado já foi conferido com o
banco, então lá o informado vence e não há o que investigar. É a distinção que
`saldoFinalConta` já fazia.

O **dinheiro** não tem esse caminho: o saldo informado da carteira não entra na
base em tela nenhuma. As duas concordam, então não é divergência — é uma
lacuna, e das duas pontas.

**Mas a carteira TEM fixa, e ignorar isso custou 663,00.** `saldoFinalDinheiro`
somava apenas `dm.lancamentos`, enquanto o banco passa por `movimentoDoMes`, que
tem o laço de `fixasConsolidadas`. Uma receita fixa marcada como recebida em
espécie entrava na cascata de Lançamentos e **não** entrava no Radar: a mesma
carteira valia 1.938,00 numa tela e 1.275,00 na outra, e o saldo final previsto
do Radar herdava o erro inteiro. Corrigido em 11/09/2026 — as duas funções
passam pelo mesmo `movimentoDoMes`.

O comentário que sustentava o atalho dizia que "o dinheiro não tem fixa nem
fatura". Nunca foi verdade: `cascataDoMes` monta a lista de fixas da carteira
com `tipoMovimento === 'dinheiro'`, e elas se confirmam como qualquer outra.
`movimentoRealDoMes` tinha a mesma suposição, então a linha do dinheiro em
`detalharMes` também mostrava só parte das entradas.

A assinatura para reconhecer isso de novo: **o saldo inicial do Radar bate com a
soma das contas e o saldo atual não**. O inicial usa a mesma função, então
quando ele bate e o outro não, a diferença nasceu DENTRO do mês — e o suspeito é
sempre uma parcela que uma das duas telas conta e a outra não.

**A terceira cópia da regra "inativar não desfaz o pagamento" estava no
Lançamentos, e custou os mesmos 663,00.** A regra foi escrita em 31/08 e
aplicada ao `realizadoMes`; `movimentoDoMes` já achava a fixa pelo id e nunca
olhou `ativa`. Mas as duas listas de fixa de `NovoLancamentoExtrato`
— `fixasCategoria`, do mês exibido, e `fcMes`, dentro da cascata — abriam com
`if (!c.fixa || !c.ativa) return false`, e **descartavam a fixa inativa antes de
chegar na linha que pergunta se ela foi confirmada**, três linhas abaixo.

O efeito, relatado pelo Guilherme em 12/09/2026: inativar a Fitway em
Configurações fez o recebimento de 663,00 — já confirmado — sumir do
Lançamentos e mudar o saldo final, enquanto o Radar seguia contando. As duas
telas voltaram a divergir pelo mesmo valor da véspera, pela mesma categoria.

Hoje o teste de confirmação vem **antes** do de `ativa` nas duas listas:
inativar diz "não me cobre mais", nunca "isso nunca aconteceu".

O que continua certo é `projecaoDaConta` pular categoria inativa (`if
(!cat.ativa) continue`): ali a pergunta é o que ainda VAI acontecer, e é
exatamente isso que inativar cancela.

Menor, também aberta: Lançamentos decide a conta da fixa por
`contaDaFixaNoMes` (respeita a troca do mês) e a projeção por
`contaDaCategoria` (só o cadastro). Muda o endereço, não o total.

**Fixa de cartão se reconhece pelo ID, não pelo nome** (24/10/2026,
relatado pelo Guilherme: Sicredi R$ 238,25 acima do banco). Lançamentos tirava
do saldo a fixa cuja categoria "é de cartão" buscando pelo NOME, e a primeira
"Plano de Saúde" do cadastro era a variante de cartão "· Consulta Médica": a
fixa de banco "· Plano de Saúde" (PIX) aparecia na lista, mas marcar ou
desmarcar não mexia no saldo, enquanto o Radar a contava. Hoje é
`ehFixaDeCartao` (`categoriaIcone.ts`), pelo id; a fatura segue pelo nome. O
valor das fixas da aba Total também saiu do nome para `valorFixaNoMes`.

**Fixa SEM PLANO e que ninguém tocou não aparece como prevista.** Pedido do
Guilherme em 15/09/2026. `valorFixaNoMes` devolve 0 quando a categoria não tem
linha no plano — e devolve 0 para **todas** quando o ano inteiro não foi
planejado. A tela desenhava cada uma como uma linha com checkbox, selo
"previsto" e `R$ 0,00`: um compromisso que o plano não conhece, cobrando ação
que não existe. Num ano ainda não planejado, o mês abria com a lista inteira
assim.

São três condições, e as duas últimas são o que impede de apagar linha viva:

- **confirmada** fica sempre. É a mesma regra que já vale para `ativa` —
  despalnejar diz "não me cobre mais", nunca "isso nunca aconteceu".
- **com valor digitado** (`fixasValorOverride`) fica. Clicar na linha e digitar
  o valor real é o gesto que precede marcar o checkbox; sumir com ela no meio
  apagaria o que a pessoa acabou de escrever.

**Não move número, e é isso que a torna admissível na tela congelada.** Os
totais do mês só somam fixa consolidada, e na cascata a não confirmada entra
valendo `f.valor`, que é 0. O que muda junto, de propósito: o mês abre menos
dias sozinho, porque `comPrevisto` deixa de apontar para dias sem nada a fazer.

A regra vive em `semPlanoEIntocada` e é chamada pelas **duas** listas —
`fixasCategoria`, do mês exibido, e `fcMes`, de dentro da cascata. Uma cópia só:
foi a divergência entre essas duas que custou 663,00 duas vezes, e as duas vezes
o sintoma foi uma parcela que uma tela contava e a outra não.

Consequência aceita: fixa sem plano deixa de ter linha para ser marcada como
paga. Quem precisa pagar uma fixa que o plano não prevê ou põe o valor no plano,
ou lança como qualquer outro lançamento.

**O cenário da previsão é escolha do usuário: pessimista, moderado ou
otimista.** A pergunta é uma só — quando uma categoria estoura o planejado, o
app assume que você compensa em outra? Decidido pelo Guilherme em 10/09/2026.

O que muda é o **nível em que a sobra é cortada no zero**:

| Cenário | Corta em | Assume que |
|---|---|---|
| Pessimista | categoria | você gasta todo o resto do planejado |
| Moderado | grupo | você compensa dentro do grupo |
| Otimista | total | você compensa em qualquer categoria |

Medido num mês de quatro categorias: reserva de 750, 450 e 270 — saldo final
de 1.770, 2.070 e 2.250 sobre a mesma conta. E vale a identidade:
**pessimista − otimista = o estouro total do mês**, porque somar só as sobras
positivas é o mesmo que descartar os negativos.

**O nível NÃO é o mesmo nos dois lados**, e isso não é descuido. Reduzir a
saída e reduzir a entrada empurram o saldo para lados opostos, então
"pessimista" maximiza a saída (corta por categoria) e minimiza a entrada (corta
no total); "otimista" faz o contrário. Sem isso o nome mentiria em metade do
cálculo. Quem decide é `nivelDoCenario` em
[`saldoConta.ts`](src/utils/saldoConta.ts).

**A unidade do corte é do MÊS, não da conta.** "Otimista compensa no total"
precisa valer entre contas também — e não valia. `faltaVariavelDoMes` recebe uma
conta e montava as parcelas só dela, então o corte no zero acontecia dentro de
cada conta e dentro de cada balde. Um estouro no Sicredi não pagava a sobra da
Caixa, e uma sobra de categoria de cartão não era paga por estouro nenhum de
banco. Consequência medida numa fixture de duas contas: **otimista devolvia
exatamente o mesmo número que pessimista** — 400 reservados onde o líquido do
mês era 0. Corrigido em 11/09/2026.

Banco e cartão entram na mesma unidade porque o balde diz por onde o dinheiro
sai, não em que nível a sobra é cortada. Entrada continua separada: é o outro
lado do razão e leva o nível oposto.

O corte agora é feito no mês e o que sobrou volta para as parcelas em
**proporção à sobra positiva de cada uma**. É a única atribuição que preserva o
invariante da função — `projecaoDoMes` é a soma de `projecaoDaConta` —, e é a
mesma ideia de sempre: o rateio não muda o total, só o endereço. No nível
`categoria` a unidade tem uma parcela só e o fator é 1, então **pessimista não
mudou em nada**.

Este é o primeiro lugar do app que **divide** dinheiro. A deriva é de ponto
flutuante e a prova confere a soma: Radar igual à soma das contas nos três
cenários, com tolerância de 1e-6.

**Pessimista é o padrão** — é o comportamento que já estava no ar, e errar para
menos é o lado certo de errar num app de finanças. `Deps.cenarioPrevisao` é
opcional justamente para que a ausência signifique isso.

Vive em `user_preferences.cenario_previsao` (text, default `'pessimista'`).
Aparece em quatro lugares: card próprio em Preferências **com o exemplo que o
explica**, nome do cenário na barra do saldo final previsto, os três botões
dentro da memória de cálculo — onde o efeito é visível na hora —, e o nome no
cartão do Radar.

O exemplo em Preferências é escolhido a dedo: o Vestuário estoura 180 e **não
há sobra no grupo dele**, que é o único formato em que moderado e otimista dão
números diferentes. Um exemplo sem esse caso ensina errado.

**Projeção é do MÊS e da CONTA ao mesmo tempo, e a soma tem de fechar.**
`projecaoDaConta` atribui cada coisa a uma conta só — conta de débito da
categoria, conta de pagamento do cartão, preferida quando não há nenhuma — e
`projecaoDoMes` é a soma dela. Nunca o contrário: enquanto os dois eram
calculados em separado, discordavam. O complemento da fatura é a única exceção,
porque o plano não diz em qual cartão o gasto cai; ele entra uma vez, na conta
que paga o cartão de vencimento mais cedo.

**O previsto se abre em partes, e as partes saem da MESMA passagem que soma o
total.** `detalharProjecaoDaConta` devolve o total e, ao lado, as linhas que o
formam; `projecaoDaConta` virou só a soma dela, com a assinatura intacta.
Feito em 26/09/2026 para o bloco de previsto do Radar — é o mesmo desenho da
memória de cálculo de Lançamentos, que só convence porque não há uma segunda
função para discordar do número.

São **quatro** partes, não duas: fixa a pagar, variável a realizar, fatura do
cartão e entradas previstas. A fatura não é fixa nem variável — é o que já foi
comprado e ainda não foi pago.

**A linha da variável carrega o valor DEPOIS do rateio (`alocado`), nunca o
`falta` cru.** É a armadilha desta parte. O corte no zero acontece no nível do
mês e redistribui a sobra em proporção, então a mesma categoria contribui
valores diferentes em cada cenário. Medido na `prova28`: variável de saída de
1.100 no pessimista e 900 no otimista — Mercado 800 → 654,55, Lazer 300 →
245,45, atravessando Sicredi e Caixa. Mostrar o cru poria 1.100 de linhas
embaixo de um total de 900, e o erro mudaria de tamanho conforme o cenário.

Os totais continuam calculados pelo mesmo código de antes, e as listas são
coletadas ao lado — `somar()` de `faltaVariavelDoMes` não foi tocado. Assim a
extração não pode mover número. A `prova28` roda a mesma fixture na versão
anterior e na nova e exige API pública idêntica, e depois que a soma do
detalhe feche com o total por conta, mês e cenário.

Ela tem um **controle negativo**, e ele não é enfeite: exige que pessimista e
otimista DIVIRJAM na fixture. Na primeira rodada eles deram 2.100 os dois, e a
parte B passava sem ter testado o rateio — a fixture não tinha estouro
compensável. Sem o controle, a prova teria sido reportada como ok.

**Gasto variável sem categoria ativa também é estouro do envelope.**
Corrigido em 05/10/2026, numa revisão do otimista pedida pelo Guilherme.
`faltaVariavelDoMes` só olhava categorias ATIVAS, e o gasto do mês numa
categoria desativada ou excluída — o que o Radar mostra em "Outras" e o Ritmo
do mês conta — não comia sobra nenhuma. Medido: 250 gastos numa categoria
desativada, e o otimista seguia reservando 200 enquanto o Ritmo dizia "Passou
do plano". Duas telas respondendo diferente se a variável estourou.

Acontece de verdade: desativar só é bloqueado com plano nos meses SEGUINTES
(`bloqueadoPorPlanejamento`), não no corrente — quem cancela a academia no meio
do mês zera o resto do ano e desativa, com o gasto do mês já lançado.

Hoje esse gasto entra como parcela de estouro (falta negativa, sem plano), com
as mesmas exclusões do Radar e do Ritmo: transferência, categoria homônima do
cartão e conta FIXA, ativa ou não. Grupo do cadastro se ativo, senão "Outras".
O pessimista não muda (estouro isolado reserva zero); o moderado só muda se o
grupo tiver sobra. O aviso de excesso do otimista passa a contar esse gasto.

A `prova40` exige, no mês corrente, **reserva do otimista === sobra do Ritmo**
e aviso === gasto − planejado do Ritmo, nos casos de categoria desativada,
excluída e variante desativada; e, contra a versão anterior, pessimista igual
em tudo e os três cenários iguais quando não há gasto fora de categoria ativa.
A `prova28` segue com 534.

**Em aberto, decisão do Guilherme:** conta FIXA paga acima do previsto (Plano
de Saúde 1.123 de 973) não entra no envelope e não reduz a reserva da variável
no otimista. "Compensa em qualquer categoria" sugeriria incluir; hoje o
envelope é só da variável.

**Na FATURA, o sinal é invertido.** Compra no cartão é gravada como
`tipo: 'entrada'` — entra na fatura como dívida — e `tipo: 'saida'` é
**estorno**, que abate da categoria (`realizadoMes`, laço da fatura). Foi o que
derrubou a primeira fixture da `prova28`: a compra de 600 gravada como
`'saida'` virou um estorno, e o estouro de 200 virou uma sobra de 1.000.

**A fatura do cartão tem dono, como a categoria tem conta de débito.** Ela
aparece na conta de pagamento do cartão — débito automático, boleto ou PIX,
tanto faz —, e na preferida quando o cartão não tem conta definida. Nunca em
todas: enquanto flutuava, cada banco projetava a fatura de todos os cartões.
Só existem essas três formas de pagar fatura; transferência foi removida do
tipo em 06/09/2026.

**O Modo Descoberta SAIU em 18/10/2026** (Guilherme: "não quero mais este
modo, com esta nova sequência de perguntas ele já sai com um plano"). Saíram
`descoberta.ts`, `DescobertaBanner`, `DescobertaModal` e `PrimeiroPlanoModal`;
o Planejamento e o Simulador sem plano só convidam a montar o plano, e a
janela "Tudo pronto" de Configurações leva ao assistente ("Montar meu plano
inicial"). Ficaram `propostaDoMes`/`planoDaProposta`, que montam o plano
inicial. Tudo abaixo sobre o Modo Descoberta é histórico.

**O MODO DESCOBERTA existia porque o público-alvo não consegue responder ao
wizard.** Quem chega sem saber quanto ganha nem quanto gasta não tem como
preencher "quanto você planeja gastar em mercado?" — e o app inteiro dependia
dessa resposta. Antes dele o usuário tinha duas saídas: inventar números, ou
sair pela porta que o próprio texto chamava de adiamento. Implementado em
11–12/09/2026.

A fase é **DERIVADA, nunca guardada**: "estar descobrindo" é exatamente
"terminou o onboarding e não tem plano em ano nenhum", e as duas coisas o app
já sabe. Um campo no banco criaria um terceiro estado capaz de discordar dos
outros dois — alguém com plano marcado como "descobrindo", ou o contrário.
Quem mede é `medirDescoberta` em [`utils/descoberta.ts`](src/utils/descoberta.ts),
e o horizonte do plano sai de `fimDoPlanejamento`, a mesma função que o
Simulador usa.

O ciclo tem duas metades, e a segunda é o que o torna honesto:

| Enquanto observa | Quando o mês fecha |
|---|---|
| faixa com progresso no Planejamento | o convite substitui o contador |
| cartão do mês diz "Descobrindo" | a proposta abre sozinha, uma vez |
| Simulador diz a DATA em que vai servir | os valores viram plano ao aceitar |

**`mesBase` não é o mês anterior, é o mês fechado mais recente COM registro**,
até um ano atrás. Quem registrou em setembro, não abriu o app em outubro e
voltou em novembro continua tendo setembro como base; olhar só para o mês
anterior deixaria essa pessoa observando para sempre.

**A proposta é o REALIZADO do mês-base, categoria por categoria, pela mesma
`construirRealizadoMes` que alimenta o Radar.** Não é média de três meses — não
há três —, nem mediana, nem projeção: é o que aconteceu. Uma segunda contagem
"para a proposta" acabaria discordando da tela que mostra o mês, e o usuário
veria 300 no Radar e 280 na proposta do mesmo mercado. O plano preenche do mês
CORRENTE até dezembro e deixa zero antes: preencher janeiro a agosto com o
gasto de setembro inventaria um passado que não houve.

**Categoria se descobre, não se escolhe antes.** Uma categoria tem doze campos
e o usuário digita UM — o nome. Tipo, movimento e conta saem do formulário em
que ele já está; ícone, cor e grupo saem do casamento com `CATEGORIAS_PADRAO`.
`fixa` sai **sempre falso**: não se sabe se algo se repete a partir de um gasto
só. A regra e a prova vivem em [`utils/novaCategoria.ts`](src/utils/novaCategoria.ts).

O grupo é a única pergunta extra, e só quando o nome não casa com nenhuma
sugestão — sem ela um mês inteiro de categorias descobertas cairia num balde
só, e é justo nesse mês que o usuário olha o Radar pela primeira vez.

**O gatilho de criar categoria vive FORA do dropdown**, numa pílula ao lado do
rótulo. Dentro da lista ele só aparece para quem já a abriu, e quem não encontra
a categoria costuma fechar antes de chegar ao fim.

**O "+ Nova" chegou à fatura e ao Lançar do celular** (18/10/2026, pedido
do Guilherme, com Lançamentos liberado só para isso). A mesma caixa
`NleNovaCategoria`: na fatura, ao lado de "Categoria" (computador e celular),
criando categoria de CARTÃO (`isCartao`, sem conta de débito); no Lançar,
como primeira linha da folha do "adicionar", criando de banco na conta
preferida e já abrindo o lançamento nela (com atalhos escolhidos, ela entra
neles). O plano dela vem pelo "Outubro fechou" da Início.

**Tentativa descartada, para não repetir:** esconder a opção fora da fase de
descoberta. Quem percebe uma categoria faltando no meio de um lançamento tem o
mesmo problema com ou sem plano.

**O modal da fase abre só pelo "Como funciona" da faixa.** Até 11/10/2026 ele
abria sozinho na primeira entrada, com o "visto" no `localStorage` — e noutro
computador abria de novo. A proposta do primeiro plano continua abrindo
sozinha UMA vez por mês-base, porque é a entrega da fase; o "visto" dela mora
na CONTA (ver "Tutoriais saíram" abaixo).

**A faixa anual da Grade some durante a descoberta.** Ela é a SAÍDA de um plano
— sem plano são quatro R$ 0,00 em destaque logo abaixo de um texto que acabou
de explicar que ainda estamos medindo, e quatro zeros grandes não leem como
"ainda não tem", leem como "está quebrado". A barra de ferramentas fica: ela é
ENTRADA, e é a porta de quem já sabe os próprios números.

**Só o mês OBSERVADO troca de texto na Grade.** Os outros onze seguem sem plano
de verdade; trocar os doze daria a impressão de que o ano inteiro está em
observação.

**O Onboarding termina em duas portas de mesmo peso**, e nenhuma é o plano B:
"Já sei meus números" leva ao wizard, "Ainda não faço ideia" leva a Lançamentos.
A pergunta que separa não é *quando*, é *você já sabe os seus números?*. A tela
"Tudo pronto!" só é alcançada pela segunda porta, então ela manda para
Lançamentos e diz o combinado — mandar para um painel vazio seria prometer uma
coisa e entregar outra.

**O Onboarding tem 4 telas, e nenhum tutorial abre sozinho.** Pedido do
Guilherme em 11/10/2026, depois de entrar com uma conta nova: "esta
explicativo, mas acredito que muitos não irão ler", e de outro computador as
explicações abriam todas de novo. Eram 13 telas antes de usar o app (6 slides,
contas, cartões, categorias, 3 subtelas de "configurar categorias", como
começar) e 12 janelas de tutorial cobrindo a tela na primeira visita, que
voltavam se ninguém marcasse "não mostrar novamente".

- **Boas-vindas é uma tela só.** Ferramentas, rotina e Aurix saíram dos slides.
- **As 3 subtelas de "configurar categorias" saíram** — e não gravavam nada:
  forma de pagamento, fixa/variável com dia e conta padrão eram descartadas.
  O ajuste fino é em Configurações. O cartão ganhou o dia de FECHAMENTO, que
  decide a fatura da compra.
- **Tutoriais saíram; a ajuda é o "?" do cabeçalho** (`PageHeader ajuda=…`,
  `AjudaTela`), com as dicas da tela e perguntas prontas que abrem o Norte já
  perguntando (`/norte?pergunta=`). O conteúdo mora em
  [`ajudaDasTelas.ts`](src/utils/ajudaDasTelas.ts), e o guia que vai no
  prompt do Norte é montado da MESMA tabela (`guiaDoAppParaNorte`): a dica e a
  resposta do Norte não discordam.
- **"Já viu" mora na conta**, no `user_metadata` do login
  ([`vistoNaConta.ts`](src/utils/vistoNaConta.ts)), com cópia no
  localStorage. É por login, não pelo dono: na conta compartilhada cada pessoa
  tem o seu. Sem migração. Explicação nova que abra sozinha usa isso.
- **"Rever boas-vindas" e "Reativar tutoriais" saíram de Preferências.** O
  primeiro reabria o cadastro inicial, e confirmar as categorias de novo
  desativava as que não estavam entre as sugeridas.

**Conta nova começa pelo PRIMEIRO ACESSO** (`/primeiro-acesso`, 17/10/2026,
protótipo aprovado pelo Guilherme: "melhorou bastante, pode publicar"). Tela
cheia, sem menu: "Para te ajudar, preciso te conhecer um pouco melhor. Vamos
lá?", e seis perguntas, uma por tela, tudo aproximado e pulável: banco do
salário e saldo (+ outros bancos), quanto recebe, o dia e se recebe 13º, cartões e
vencimento (fechamento = vencimento − 7, ajustável), "Quais contas você paga
todo mês?" (valor, dia e "Como você paga?": PIX · Boleto (separados em 23/10/2026, pedido dele, porque só boleto entra na lista de dívidas a quitar) · Débito
automático · No cartão · Em dinheiro, + "Outra conta"), o dia a dia num
passo próprio (chute, + "Outro gasto"), e quanto falta: o financiamento
marcado nas contas (casa ou carro) aparece pronto, pedindo só quantas
parcelas faltam, e as compras parceladas. O resultado mostra a sobra
(contas, dia a dia estimado, parcelas), quando as parcelas acabam, e pergunta
"Quanto você quer guardar por mês?". Regras em
[`primeiroAcesso.ts`](src/utils/primeiroAcesso.ts); `prova74` (65).

- **Grava na hora:** contas (banco do salário preferido), cartões pagos por
  ele, categorias sugeridas ligadas, forma de pagar e conta de débito das
  marcadas, nome livre por `montarCategoria`, e a meta em `objetivos` do mês
  atual a dezembro.
- **O plano inicial nasce no fim do primeiro acesso** (18/10/2026, pedido
  do Guilherme: "o cliente informou um monte de coisa mas não se usa para
  nada"). Os valores informados viram o plano do primeiro mês INTEIRO por
  12 meses, o mesmo valor todo mês (`planoDoPrimeiroAcesso` em
  `primeiroPlano.ts`: `propostaDoMes` + `planoDaProposta` com realizado
  vazio). Mês inteiro = o corrente até o dia 5, senão o seguinte
  (`primeiroMesCompleto`; dezembro pela metade vai para janeiro do ano
  seguinte), pedido dele: "se o cliente entrar no meio do mês, o plano não
  faz sentido". São 12 meses, atravessando a virada do ano
  (`MESES_DO_PLANO_INICIAL`, um plano por ano): quem entra em 18/10 tem
  plano de nov/2026 a out/2027. Até dezembro, como era no começo, quem
  chegava em outubro saía com dois meses de plano, e em janeiro as contas
  sumiam e o Simulador ficava sem horizonte (análise da chegada,
  `analises/chegada-do-cliente-v2.md`). `prova76` (18). A tela diz "Vamos construir um plano inicial" e que ele é
  um ponto de partida, revisado com os lançamentos. Fim de financiamento e
  parcela (`ate`), parcela no cartão a partir do mês da fatura (`desde`), 13º
  em nov/dez; as contas marcadas viram FIXAS com o dia e a meta começa no
  mesmo mês do plano. Nunca por cima de um ano que já tem valor planejado.
  Sem nenhum valor informado não há plano. `prova75` (15).
- **O fim do primeiro acesso é um guia** ("Conheça o seu Compass One", mesmo
  dia: o cliente "fica sem rumo" ao cair na Início). As telas na ordem do
  menu (Todo dia · Todo mês · Todo ano), cada uma uma `Escolha` com seta que
  abre a caixa azul com o resumo do "?" (`AJUDA`, uma fonte só) e quando
  usar. Embaixo, "Anotar meu primeiro gasto" e "Ir para o início"; é ali que
  tudo é gravado.
- **Parcelas dizem como são pagas** (mesmo dia, pedido dele). No CARTÃO, as
  que faltam são LANÇADAS na fatura do cartão escolhido como a FaturaCartao
  grava (id `<base>-<p>`, `parcelaAtual` pelo "de quantas no total", só a
  1ª consolidada), na categoria "Compras parceladas" (criada, de cartão).
  Débito automático, PIX/boleto ou dinheiro: a compra vira categoria
  TEMPORÁRIA com o dia, fixa ao nascer o plano, e NÃO é lançada: segue a
  regra "fixa só conta quando confirmada". Financiamento e parcelas levam
  `ate` (último mês; no cartão, contado do mês em que a fatura vence), e
  `planoDaProposta` zera os meses depois dele.
- **No computador, as perguntas ficam num celular desenhado** (moldura
  `#0b1533`, rola por dentro, Continuar preso embaixo; pedido do Guilherme,
  mesmo dia, sobre o protótipo). As boas-vindas seguem em duas colunas, sem
  moldura. Todo passo de escolha é uma lista (`Escolha`): tocar marca e abre
  embaixo a caixa azul (`CaixaAzul`, entra como slide, `pa-abre`/`pa-slide`)
  com as perguntas daquele item; dentro dela rótulos e pílulas usam a paleta
  do fundo escuro (`NaCaixa`). Bancos (o primeiro é o do salário, "O salário
  cai aqui" troca), cartões (o vencimento), contas do mês e dia a dia. O que a
  pessoa acrescenta ("Outra conta", compra parcelada) e o financiamento são a
  mesma caixa azul, com ✕ (pedido do Guilherme, 18/10/2026).
- **O que já está na fatura** (18/10/2026, análise da chegada: sem isso, no
  primeiro vencimento a fatura do app saía bem menor que a do banco). Cada
  cartão marcado pergunta quanto já tem na fatura ABERTA e, entre o
  fechamento e o vencimento, quanto falta pagar da FECHADA
  (`faturasDeHoje`). Vira um lançamento por fatura na categoria "Compras
  antes do Compass One" (criada, de cartão); na aberta, menos as parcelas já
  lançadas nela, porque o app do banco mostra o total. Entra também no plano,
  só no mês em que pesa (`pontuais` nas estimativas), para não aparecer como
  estouro; antes do primeiro mês do plano fica como gasto do mês. A lista de
  cartões tem "Outro", com o nome, como a dos bancos. `prova77` (23).
- **O mês da chegada não é julgado** (18/10/2026, etapa 3 da análise da
  chegada). Quem entra depois do dia 5 tem o plano a partir do mês seguinte,
  e o mês da chegada ficava sem plano: as contas informadas não apareciam
  para pagar nem no saldo previsto, e o salário que ainda não caiu fazia a
  frase dizer "gastando mais do que ganha". Hoje o plano desse mês leva SÓ
  as fixas que vencem depois de hoje (banco e dinheiro; a do cartão cai na
  fatura), o salário que ainda vai cair e as faturas que pesam nele
  (`comMesDaChegada`); o dia a dia não, porque não se sabe quanto falta de
  um mês pela metade. `estimativas.chegada` guarda o dia, e `mesDaChegada`
  desliga os julgamentos (`usaPlanoNoMes`, ritmo, estouradas) e tira o mês
  do comparativo e da precisão. A Início e a Bússola dizem "Este mês é para
  conhecer seus gastos. Anote o que puder: o seu plano começa em
  [mês]", com ponto azul-claro. A meta segue começando no mês do plano.
  O Radar (congelado) não mudou. `prova78` (19).
- **O saldo informado tem DATA: hoje ou dia 1º** (19/10/2026, análise da
  chegada v3, C4; Guilherme: "cliente pode optar em lançar o saldo do dia 01
  e lançar tudo que já passou, ou saldo do dia, e lançar de hoje em diante.
  Assim evita lançar e não somar"). O saldo inicial é a base de antes de
  tudo, então lançar o que já aconteceu contava duas vezes. O primeiro
  acesso pergunta "a partir de quando?" no passo dos bancos ("De hoje em
  diante", o padrão, ou "Desde o dia 1º"), e cada conta grava
  `saldoInicialDesde` (coluna `saldo_inicial_desde`, migração 020; sem ela o
  app grava as contas sem a data). Lançamento NOVO antes dessa data é
  recusado com aviso em Lançamentos (inclusive as duas pontas da
  transferência e a troca de dia na edição), na fatura e no Lançar
  (`lancamentoAntesDoSaldo` em [`saldoDesde.ts`](src/utils/saldoDesde.ts));
  nenhuma conta do saldo mudou. O cartão leva a data de HOJE só quando a
  fatura foi informada (o app do banco mostra o total de agora). No mês da
  chegada, com o dia 1º, TODAS as fixas do mês entram no plano (as vencidas
  se confirmam sozinhas ou ficam atrasadas); com hoje e chegada até o dia 5,
  as fixas que venceram até hoje saem do plano do mês. Em Configurações o
  banco tem "Esse saldo é de quando?" (dia 1º / hoje; tocar na marcada tira
  a data), pedido dele no mesmo dia: "deve permitir a mudança se o cliente
  mudar de ideia". Conta nova lá nasce com hoje; conta antiga, sem data,
  não trava. `prova85` (29).
- **O primeiro mês explica o aperto das faturas de antes** (19/10/2026,
  análise da chegada v3, C7). Quando o mês tem fatura informada no primeiro
  acesso (`estimativas.pontuais`, `comprasDeAntesNoMes`) e a frase do topo
  seria "cuidado" ou "vermelho", `mensagemComComprasDeAntes` troca: se sem
  essas compras o mês ficaria bem, "Este mês fica apertado só por causa das
  compras no cartão feitas antes de você chegar. Sem elas, o mês fecharia
  bem."; se não, a frase de sempre + "Parte disso são compras no cartão
  feitas antes de você chegar." Sem números (a regra de 13/10; a análise
  sugeria "R$ 1.330"). Início do computador e Bússola (que só troca a frase
  do status nesse caso). No resultado do primeiro acesso, a sobra continua
  sem as faturas, e embaixo da legenda uma dica diz quanto já há nelas e em
  que meses pesam (`faturasInformadas`, os mesmos meses dos `pontuais`).
  `prova87` (13).
- **"Outubro fechou": o que vai se repetir entra no plano pela Início**
  (18/10/2026, pedido do Guilherme ao perguntar como uma categoria criada no
  meio do mês entra no plano: "no início é bom, toda informação ou ação parte
  desta tela"). A partir do dia 1, no "Pede sua atenção" da Início e da
  Bússola, até cada item ser resolvido: categoria VARIÁVEL com gasto no mês
  que fechou e sem plano no mês de hoje ("Colocar no plano" / "Foi só uma
  vez"), e, no primeiro mês do plano inicial, o gasto que ficou longe do
  estimado no primeiro acesso, 10% e R$ 20 ou mais ("Ajustar o plano" /
  "Manter como está"). O valor oferecido é o gasto sem parcelas, editável,
  e grava do mês de HOJE até o fim do plano (`valorMesAMes`, parcela por
  cima, em itens): exceção consciente à regra de o mês corrente não se
  mexer, porque o valor é o do mês que fechou. Fixas e as categorias do que
  já estava na fatura ficam de fora; quem entrou por convite não vê.
  "Lembrar depois" some até amanhã. Regras em
  [`mesQueFechou.ts`](src/utils/mesQueFechou.ts), janela
  `MesQueFechouDialog`; `prova79` (15).
  "Colocar no plano" virou "Todo mês" e ganhou **"Em parcelas"** (19/10/2026,
  análise da chegada v3, C5: IPVA, matrícula, seguro), só para categoria
  nova: "Ainda faltam N meses", e o valor vai só nesses meses a partir de
  hoje (`colocarNoPlano` com `meses`); os seguintes ficam como estão.
  `prova86` (9).
  **O gasto anotado pode ser parcial** (21/10/2026, decisão do Guilherme
  sobre a análise da chegada v3, C9). No mês da chegada com o saldo "a
  partir de hoje", os dias antes dele não têm lançamento
  (`diasAnotados`: o `saldoInicialDesde` de banco ou dinheiro mais cedo
  naquele mês, ou o dia da chegada; "desde o dia 1º" é o mês inteiro). A
  janela diz "Você anotou 14 dias de outubro (18 a 31)", oferece a MÉDIA
  (gasto ÷ dias anotados × dias do mês, o valor sugerido), "Só o anotado"
  e, na categoria nova, "Esperar [mês seguinte]" (não grava; a virada
  seguinte pergunta de novo com o mês inteiro). No mês inteiro, nada
  muda: "Ajustar o plano" / "Manter como está". Uma pergunta "Você anotou
  todos os gastos?" para o gasto abaixo do estimado foi tirada no mesmo
  dia (Guilherme: "dá impressão de desconfiança e pressão; quem está no
  controle é o usuário, o Compass dá o caminho"). `prova94`. A categoria sem plano diz "Gastou R$ X em outubro · sem plano
  neste mês", o termo do Radar, nunca "fora do plano" (pedido dele no
  mesmo dia: não havia plano).
- **Outra receita além do salário** (20/10/2026, pedido do Guilherme sobre
  a análise da chegada, N5: "Além dessa receita existe alguma a mais?"; uma
  versão "Mais alguém da casa ajuda nas contas?" foi trocada no mesmo dia,
  porque a pergunta geral cobre salário do cônjuge, aluguel e bico). No
  passo da renda: "De onde vem?" (vira o NOME da categoria; vazio, "Outra
  renda"), quanto entra por mês (média, se varia) e, com mais de um banco,
  em qual cai. Receita VARIÁVEL, grupo Renda, sem dia, no plano todo mês
  desde o primeiro mês inteiro; sem 13º (o 13º sai só do salário) e fora do
  mês da chegada, como o dia a dia. Uma só: mais de uma vai somada e se
  separa em Configurações. A sobra do resultado soma as receitas. `prova93` (14).
- **Mais de um banco ou cartão:** contas do mês, outras contas e parcelas
  perguntam "De qual banco sai?" / "Em qual cartão?" (só com mais de um;
  sem escolha, o banco do salário e o primeiro cartão).
- **13º** (pedido do Guilherme no mesmo dia): categoria "13º salário"
  (receita, Renda), estimada pelo salário líquido, metade em novembro e
  metade em dezembro, e só lá (`valoresDoDecimo`). A proposta tira o 13º das
  linhas do mês (senão viraria doze 13º) e o põe à parte no plano.
- "Prefiro configurar tudo sozinho" leva a Configurações (`PrimeirosPassos`),
  e quem já tem conta cadastrada também segue por lá
  (`vaiParaPrimeiroAcesso`). Membro nunca vê.

**O guia de boas-vindas (Onboarding) saiu em 12/10/2026.** Escolha do
Guilherme: "quem quer arrumar suas finanças precisa saber usar as telas de
configurações". Conta nova cai em Configurações com `PrimeirosPassos` no topo:
recebe as categorias sugeridas JÁ LIGADAS (desde 17/10/2026, escolha dele no card; antes vinham desativadas, e o "importar sugestões" de Configurações segue trazendo desativadas), e o
app fica lá até haver uma conta e uma categoria ativa (com as sugeridas ligadas, basta a conta; a janela "Tudo pronto" espera a pessoa abrir Categorias) — aí `onboardingCompleto`
vira verdadeiro (o Modo Descoberta depende dele) e a faixa oferece "Começar a
lançar" e "Começar meu plano". `/onboarding` cai na "/". Membro de conta
compartilhada nunca vê a faixa. **As notas sobre o Onboarding abaixo e acima
(portas, 4 telas, nomes do assistente) são histórico.**
Na janela "Tudo pronto" (17/10/2026, etapa 1 da jornada do cliente leigo,
`analises/jornada-cliente-1-ano.md`), a porta recomendada é LANÇAR: o texto
diz que, quando o mês fechar, o app monta o primeiro plano com os números
reais (Modo Descoberta), e o assistente fica como "Já sei meus números:
montar o plano". Quem inventa números no primeiro dia pula a Descoberta.
O objetivo escolhido no assistente (`objetivoUsuario`) vai para o contexto
do Norte, que puxa a dica para ele; antes era gravado e nenhuma tela lia.
A política de privacidade cita o Google (Gemini) como operador do Norte,
com o que é enviado; recurso novo que mande dado a terceiro entra lá.

**Configurações abre numa tela de ícones, e o primeiro acesso anda sozinho.**
Pedido do Guilherme em 12/10/2026, ao criar uma conta nova para testar: o
formulário de conta, estreito e com rolagem própria no meio da página vazia,
"ficou muito ruim". Ele quis manter Configurações ("para o usuário já saber
onde ir") e escolheu as duas ideias juntas:

- `/configuracoes` sem `?aba` abre a tela de ícones, no computador também —
  as opções do menu, na mesma ordem, com o que já está cadastrado ("2 contas",
  "Opcional", "Nenhuma ativa"). "‹ Configurações" volta para ela. As caixas
  são do azul-escuro dos cartões (`#0f2878 → #1e40af`), com ícone Tabler
  branco num quadrado translúcido, no lugar dos emojis — pedido dele no mesmo
  dia.
- A tela de ícones tem o `PageHeader` azul "Configurações", como as outras.
- As boas-vindas são uma JANELA (`PrimeirosPassos`), aberta uma vez por login
  na tela de ícones ("visto" na conta, `boas-vindas-configuracoes`), com os
  três passos na ordem do menu (Contas · Cartões opcional · Categorias),
  "Começar →" e "Explorar primeiro". Abre com a bússola da tela de login
  (`SeloCompass`, em `LogoCompass.tsx`) e "A sua jornada começa hoje com
  apenas 3 passos rápidos" — a logo é sempre a mesma, pedido dele. Dentro de cada cadastro fica uma barra
  fina com os passos e "Pular cartões →". No primeiro acesso, salvar uma
  conta leva aos cartões e salvar um cartão às categorias; ao ter conta e
  categoria ativa, a janela "Tudo pronto" oferece lançar ou montar o plano.
- Sem nenhuma conta, o formulário vira a tela: 520px, título "Cadastre sua
  primeira conta" e a página rola, não a caixa.

**Todo atalho redondo é a bolinha azul com ícone desenhado** (13/10/2026,
pedido do Guilherme: "usar o mesmo modelo [...] da tela de configuração").
`Atalho` (Início do computador e Bússola do celular) e a folha "Mais" da
barra de baixo usam `BOLINHA_AZUL` (`#0f2878 → #1e40af`, em
`mobile/estilo.ts`) com ícone Tabler branco (`icone="ti-…"`): Lançar
`ti-plus`, Planejamento `ti-calendar-stats`, Pagar contas `ti-receipt`, Posso
comprar? `ti-shopping-cart`, Radar `ti-radar-2`. Emoji em atalho, não. A
fonte Tabler vem do pacote `@tabler/icons-webfont` (importado em
`main.tsx`, servido com o app desde 25/10/2026; antes era o CDN no
`index.html`), então funciona sem internet e na prévia local.
A barra de baixo do celular também (mesmo dia): Início `ti-home`, Radar
`ti-radar-2`, Norte `ti-compass`, Mais `ti-menu-2`, na cor do rótulo (azul
ativo, `textoSuave` inativo), e o "+" flutuante com `ti-plus` sobre
`BOLINHA_AZUL`.

**Emoji como ícone saiu do app** (13/10/2026, escolha do Guilherme no card,
"itens 1 a 4", com Lançamentos e Radar liberados SÓ para isso): menu
lateral, abas (Lançamentos, Simulador), ferramentas do Planejamento, títulos
de seção, cartões, Norte e Configurações usam ícone Tabler; os rótulos de
formulário ("Dia", "Categoria", "Valor"…) ficaram só com o texto, e os
títulos pequenos do menu ("Todo dia"…) também. `KpiCard` e `EmptyState`
aceitam `icon="ti-…"`; `norteProativo` guarda nomes Tabler. Ficam: 👋 nas
saudações, símbolos dentro do texto (✓ ⚠ ✕ ✎ ★ ▲▼), o ícone que é DADO do
usuário (categoria, conta, grupo e seus padrões quando vazio) e, por
enquanto, Login, Cadastro, Redefinir senha e o assistente do plano.

**O ícone da categoria e da conta também é desenhado, e continua gravado
como emoji** (13/10/2026, pedido do Guilherme: "no lançamento, radar,
planejamento os ícones das categorias também"). O banco de todo usuário tem
emoji, então só a LEITURA mudou: [`iconeDesenhado.ts`](src/utils/iconeDesenhado.ts)
traduz cada emoji dos seletores e das categorias padrão para um nome Tabler
(🛒 → `ti-shopping-cart`), e `IconeCat` desenha. Emoji fora da tabela segue
como emoji. O seletor do cadastro mostra os desenhos e grava o emoji de
sempre — nenhuma migração, e o app antigo continua lendo. `IconeRedondo`
converte sozinho quando recebe texto, na cor da categoria escurecida até
3,3:1 no branco (`corDoIcone`). Dentro de `<option>` não há como desenhar:
o emoji saiu e fica só o nome.

**O Onboarding nunca desativa categoria, e não abre para quem já o fez.**
Relatado pelo Guilherme em 12/10/2026: entrou pela digital e todas as
categorias estavam inativas. Desde a conta compartilhada (10/10), o login
passava pelo `resolverDono` (rede) antes de carregar, e nesse intervalo havia
usuário com `carregando` falso e `onboardingCompleto` falso: a "/" mandava
para `/onboarding`, a URL ficava lá depois da carga, e confirmar o passo das
categorias trocava `ativa` pelo "está entre as 10 sugeridas". Hoje o
`onAuthStateChange` liga `carregando` antes do `resolverDono`; o Onboarding
redireciona para "/" se montar com o onboarding já feito; e categoria que já
existe só é ligada ali, nunca desligada.

**O que não dá para testar na própria conta.** `descoberta.ativa` exige nenhum
plano em ano nenhum, então quem já tem plano nunca vê nada disso. Validar exige
conta nova; e para ver o convite é preciso registrar num mês JÁ FECHADO, senão
não há `mesBase`.

---

**`PageHeader` não vai na `QuickLaunch`**, que é a home do mobile. O componente
traz ícone, breadcrumb, título e subtítulo — vocabulário de tela interna. Numa
home ele viraria navegação para lugar nenhum. Decidido em 30/08/2026.

Antes de concluir que uma tela "não tem `PageHeader`", conferir os **componentes
filhos**: em Configuracoes, NovoLancamentoExtrato e RevisaoMensal o cabeçalho
vive num filho (`CfgPerfil`, `NleHeader`, `PlanRevisao`). Uma auditoria que olhou
só o arquivo da página contou as três como ausentes. A `FaturaCartao` também não
leva: ela é a aba "cartão" **dentro** do NovoLancamentoExtrato, e ganharia um
segundo cabeçalho empilhado.

**Despesas sobre fundo azul** aparecem em amarelo no Planejamento e em vermelho
claro em Lançamentos. As duas telas divergem por decisão de design, não por
descuido.

**A apresentação é DIRETA, sem analogias** (24/12/2026, pedido do Guilherme:
"algo direto, simples; como será gratuito, não necessita de analogia ou
persuasão"). `Apresentacao.tsx` é a "/" do www e o que o `prerender.tsx`
escreve: o que o app faz, telas reais (`public/landing/app-*.webp`, conta de
exemplo), como começar, grátis, dúvidas. Nada de voo, mapa, lista de dores ou
promessa. Letra do app. O voo (`LandingPageV2`) e o mapa (`LandingPage`)
ficam só no código: desde 29/12/2026 `/v2` e `/v1` levam a `/apresentacao`
(escolha do Guilherme no card). Revê o parágrafo "A apresentação do voo é a
página oficial" abaixo.
**`/apresentacao` mostra a MESMA página sem nunca ir para o app** (28/12/2026,
Guilherme: "quem tem conta não precisa ver a página, mas eu que estou
desenvolvendo quero ver"). A "/" segue levando ao app quem já entrou.
No mesmo dia da apresentação, a página `/educador` (`FaleComEducador.tsx`) ganhou o mesmo
estilo: o que é, o que inclui, quanto custa e como contratar. O e-book diz
"Em breve" até ficar pronto (R$ 97,00).

**Caixa de Mensagens** (18/11/2026, pedido do Guilherme; o WhatsApp do
cadastro foi descartado por ele em 16/11). `/mensagens`: Comunicados (do
suporte para todos) e Suporte (a conversa de cada LOGIN com o suporte,
"Respondemos em até 2 dias úteis"), lado a lado no computador e em pílulas
no celular. Administrador = linha em `suporte_admins` (cadastrada por SQL):
vê "Novo comunicado para todos" e a lista de conversas, e responde como
"Suporte Compass One". Não escondida (pedido dele): botão acima do nome no pé
do menu, envelope ao lado do olho na Bússola e item no "Mais", todos com o
selo de não lidas (`useMensagensNaoLidas`, ciano `#22d3ee` com `#0b1460`).
Toda mensagem nova manda e-mail pela função `mensagem-email` (pessoa →
administradores; resposta → pessoa; comunicado só se marcado e só para quem
aceitou ofertas), uma vez por mensagem e sem rajada (30 min / até ler).
Migração 026; regras em [`mensagens.ts`](src/utils/mensagens.ts);
`prova122` (29) e `prova122-banco.sql` (21, RLS num Postgres 16).
Com a tela aberta, o chat é em TEMPO REAL (mesmo dia, Guilherme: "o chat não
pode demorar"): `ouvirMensagensNovas` assina os INSERTs de `mensagens_suporte`
(migração 027, publicação `supabase_realtime`; o RLS filtra) e relê na hora;
a busca de 30 s fica de reserva. O selo do menu segue a cada 2 min, para não
abrir conexão em todo app aberto (limite de 200 no plano gratuito).
**Aceite de novidades e ofertas por e-mail** (mesmo dia, Guilherme: "sim,
mantemos o aceite para mandar ofertas"): caixa DESMARCADA no cadastro (e no
primeiro acesso para quem entrou pelo Google ou nunca respondeu), com a data,
em `user_metadata.ofertas_email` / `ofertas_email_em`; muda no Perfil
(`CfgOfertas`). Está na política de privacidade.

**Histórico: o passado por categoria** (09/12/2026, pedido do Guilherme:
"o Planejamento mostra o futuro, o Radar o presente, falta o passado por
categoria"). `/historico`, no menu Todo mês (no celular, no "Mais"), e o
botão "Ver meses anteriores" no topo do Radar (computador e celular). Uma
tabela grupos (fechados, como no Radar) × os 6 últimos meses FECHADOS (setas
voltam; começa no primeiro mês com registro), com Média (zeros contados) e
Total; em cada célula, em cima o que gastou/recebeu e embaixo o planejado,
sem "R$" (o cabeçalho diz "em R$"), para Média e Total caberem. "gráfico"
na categoria ou no grupo abre colunas do realizado, o plano em linha e a
média tracejada, com a lista dos meses ("Saldo do plano" / "Passou do
plano"). Só mostra: nada a editar, nenhuma frase de julgamento. Os números
são os do Radar por `mesDoRadar` (extraída de `relatorioPlanoRealizado.ts`,
a mesma passagem da planilha do Exportar, que já traz esse comparativo por
ano). Regras em [`historicoPorCategoria.ts`](src/utils/historicoPorCategoria.ts);
`prova142` (56).

**A Início virou o RESUMO do mês** (15/12/2026, Guilherme: "no mobile como
abre no lançamento rápido, a tela início não faz sentido"). Menu e barra de
baixo dizem "Resumo" (`ti-layout-dashboard`); a rota segue "/" e
`/dashboard`. No mês corrente, celular e computador mostram os mesmos
quadros: topo com o saldo de hoje e "[Mês] termina com" (sem "previsto"),
Confira seus saldos, Débito automático, **Cartões** (`CartoesCard`,
[`faturasDoResumo.ts`](src/utils/faturasDoResumo.ts): a fatura em aberto e,
até vencer, a fechada; total sem a fixa programada), **Plano do mês**
compacto (`PlanoResumidoCard`: Planejado · Realizado · Disponível/Passou do
plano, Planejado · Recebido · A receber, "N grupos passaram do plano" e a
meta; régua do Radar), Contas da semana com o "Pagar" (de volta ao celular)
e Pede sua atenção. Saíram do mês corrente o cartão grande "Resumo do mês",
o "Plano do mês" por grupos e o gráfico de evolução; no computador, meses
passados e futuros seguem como antes. As notas acima sobre a Início são
histórico onde divergem.

**"Radar 2", para comparar** (15/12/2026, pedido do Guilherme: "algo mais
simples e fácil de entender"; ele quis um item SEPARADO no menu, sem mexer no
Radar). `/radar2` é o `RadarFinanceiro simples`: mesmo topo, e cada grupo um
card com o nome no cabeçalho e Planejado · Realizado · Disponível ("Passou do
plano R$ X" quando passa; receita: Recebido · A receber). Tocar abre as
categorias em cards iguais, em Fixas e Variáveis (fixa: "A pagar" / "✓ pago").
Borda verde dentro do plano, laranja `#c2410c` de 90% a 100% (o corte de
`faixaRadar`), vermelha com triângulo de atenção desenhado quando passou;
neutra sem plano, a pagar e a receber. Nenhuma conta nova: `radarSimples.ts`
lê `destaqueDoGrupo` e `terceiraColuna`. Sem lançamentos nem "ajustar plano"
na categoria. Menu "Radar 2" no computador e no "Mais" do celular.
No mesmo dia (pedidos dele): aberto, o grupo fica AZUL (`var(--cx-azul)`, números
brancos) e as categorias entram DENTRO do card, numa faixa clara; fechados
seguem brancos. No computador o aberto ocupa a linha inteira, no começo da
linha em que estava.
`prova144` (10).

**"Radar 3", painel de instrumentos** (15/12/2026, Guilherme: "me surpreenda,
faça algo novo"; "Pode" para publicar). Outro item separado no menu, `/radar3`
(`RadarFinanceiro painel`, `RadarPainel.tsx`): cada grupo é um MOSTRADOR
(meio velocímetro, escala até 125%, faixas verde/laranja/vermelha da
`faixaRadar`, ponteiro e traço nos 100%), com "N% do plano", o terceiro valor
do Radar 2 e "R$ X de R$ Y"; sem plano, "· sem plano" e sem julgar. Aberto, o
grupo fica azul na linha inteira e as categorias viram RÉGUAS (plano = trilho,
realizado = preenchimento, traço nos 100%). Nenhuma conta nova: lê
`tresValoresDoGrupo`/`DaCategoria` de `radarSimples.ts`. Menu "Radar 3"
(`ti-gauge`) no computador e no "Mais" do celular.
**O painel virou O Radar** (mesmo dia, Guilherme: "Radar 3 pode usar no
lugar do Radar atual"). `/radar` abre o `RadarFinanceiro painel` com o título
"Radar"; `/radar3` leva a `/radar` e o item "Radar 3" saiu do menu. O Radar 2
segue no menu. O cardápio antigo não tem mais rota (o código fica).
**Radar 2 e o cardápio antigo SAÍRAM** (16/12/2026, Guilherme: "pode tirar o
radar 2 e código do antigo e do 2"). `/radar2` leva a `/radar`; saíram do menu
e do código `RadarSimples.tsx`, `EvolucaoGrupo.tsx`, `EvolucaoLinha.tsx`,
`TabelaPlano.tsx`, `ResumoRadarFaixa.tsx`, `AcResumoBoxes.tsx`, as linhas
antigas do `AcMobileView` e o "ajustar plano" do Radar (o painel não o
oferecia; o Planejamento segue com ele). `AnelGrupo` mudou para o próprio
arquivo. As contas (`radarSimples.ts`, `radarCores.ts`) ficam: o painel as lê.
As notas acima sobre o cardápio, o Radar 2 e as linhas do Radar são histórico.

**No Radar, o grupo abre em três passos** (23/12/2026, pedido do Guilherme:
"aparece o geral, ao clicar aparece os 2, e ao clicar na fixa ou variável
abre a lista de categoria"). O grupo aberto mostra dois mostradores, Fixas e
Variáveis, e tocar num deles abre as categorias dele (um por vez). A régua é a
do grupo (`tresValoresDaParte` em `radarSimples.ts`); só a despesa fixa diz "A
pagar" e não fica laranja perto de 100%. Grupo com uma parte só abre direto nas
categorias. Débito × crédito foi mostrado e preterido: o plano por forma de
pagar é só intenção. Grupo só de fixas segue a mesma regra ("A pagar" ou
"✓ pago", sem a sobra de centavos como "Disponível"). `prova148` (15).

**No Radar, a categoria abre os lançamentos e o lançamento abre a edição**
(29/12/2026, pedido do Guilherme; prévia aprovada). A lista fica dentro do
cartão da categoria (uma por vez), do mais recente ao mais antigo. A edição não
tem formulário próprio: `EditarLancamentoDialog` abre `NovoLancamentoExtrato`
ou `FaturaCartao` em `soEdicao`, só com o formulário, no mês e na conta do
lançamento (`ref`, em `construirRealizadoMes`; informativo, nenhuma conta lê).
Mudar a edição em Lançamentos muda a do Radar. A fixa paga aparece no dia dela,
não mais no dia 1. Junto, bug: "Excluir" compra parcelada não apagava nenhuma
parcela no cartão que vence no mês seguinte ao fechamento
(`excluirSerieDeParcelas`). `prova152` (14).

**No Radar, despesa com gasto e SEM PLANO tem o gráfico todo vermelho**
(01/01/2027, Guilherme: vazio, "parece que não foi gasto nada"): a régua da
categoria e o mostrador do grupo ou da parte, sem ponteiro nem marca dos 100%
(no grupo aberto, azul, o preenchimento é branco como nos outros). Só o
desenho: textos, borda e números seguem iguais. Receita sem plano não muda.
`gastoSemPlano` em `radarSimples.ts`; `prova144` (12).

**"Exportar dados"** (02/12/2026, pedido do Guilherme: "não será usado com
frequência"; um botão em cada tela foi recusado). Página `/exportar` no menu
(Minha conta no computador, "Mais" no celular), Excel ou CSV: lançamentos do
mês (uma conta, um cartão, o dinheiro ou todas; fixa só quando marcada, a
fatura que vence no mês, a programada sem somar) e Planejado × Realizado do
ano (a régua do Radar, `totaisDoMes`), com "% do plano" = Realizado ÷
Planejado. No .xlsx, %, saldo e totais são FÓRMULAS com o resultado gravado
(`formula` na `Celula`, `fullCalcOnLoad`). O .xlsx é escrito à mão
([`planilhaXlsx.ts`](src/utils/planilhaXlsx.ts)), sem biblioteca. Google
Planilhas (só de ida, recriando a planilha apagada) fica para depois.
`prova139` (100).
O **Planejamento anual** entrou no Exportar (14/12/2026, pedido do Guilherme):
uma aba com receitas e despesas por grupo (Fixa/Variável), os 12 meses e o
total do ano, totais de grupo, "Despesas fixas" (SOMASE na coluna Tipo) e
"variáveis", e o resumo de cada mês (saldo inicial, resultado, saldo final,
"Quanto quero guardar", "Falta para a meta"), tudo em fórmula. Os números são
os da tela do Planejamento (`dadosPrevistoDoAno` + `previstoDoAno`); linha
zerada no ano fica fora. [`exportarPlanejamento.ts`](src/utils/exportarPlanejamento.ts);
`prova145` (131).

**Análise do mês** (24/12/2026, pedido do Guilherme: um documento curto do
mês, com gráficos, cenários e comparativo, que qualquer pessoa entenda, na tela
e em PDF; o conteúdo ficou com o Claude). `/analise-do-mes`, no menu e no "Mais".
Quadros: o que mais pesou (grupos, fixas × variáveis), como ficou o plano, o
que vale observar (até quatro), o seu saldo, comparado com antes (6 meses) e os
três cenários com os próximos meses do plano (só no mês de hoje e no que acabou
de fechar). Até o dia 5 abre no mês que fechou. Os números E as frases moram em
[`analiseDoMes.ts`](src/utils/analiseDoMes.ts), sobre `mesDoRadar`,
`balancoDoPlano`, `memoriaDoRadar` e `saldosPrevistosEmSerie`: nenhuma conta
nova, e tela e PDF desenham o MESMO objeto. O PDF (`analisePdf.ts`, jsPDF, texto
de verdade) nasce no aparelho e a biblioteca só é baixada quando a tela abre;
no celular abre a folha de compartilhar. O olho fechado esconde a tela, não o
PDF. `prova150` (54).

---

## Mobile

**O celular não calcula número nenhum: lê as funções do web.** Fase 1 do
plano "celular como Bússola Financeira", liberada pelo Guilherme em
10/10/2026 (antes o mobile só seria atacado depois do web). Havia três contas
próprias, e as três discordavam do Radar:

- **Quick Launch**, saldo da conta: `calcSaldoBanco` somava só os lançamentos
  até hoje — sem fixa confirmada, sem pagamento de fatura. Medido na `prova58`:
  1.920 contra 920 do Radar com um aluguel de 1.000 confirmado. Hoje é
  `saldoRealizadoConta`. O "disponível" de cada categoria são as linhas de
  `totaisDoMes`, por (nome, variante), cartão incluído.
- **CompassCard** (a bússola da home, removida na Fase 3): somava entradas − saídas do extrato,
  com transferência como gasto e sem cartão. Hoje a frase é a do topo do Radar
  (`resumoDoMes`) e o status é o estado do `ritmoDoMes`.
- **Radar do celular** (`AcMobileView`): "Quanto tenho" era receitas − despesas
  do mês e o "Saldo previsto fim do mês" era receitas − despesas planejadas,
  sem o saldo com que o mês abriu. Hoje recebe `saldoAtual` e
  `memoria.fechamento` do `RadarFinanceiro`, e mostra a `ResumoRadarFaixa`.

**Compra no cartão pelo Quick Launch entrava como ESTORNO.** Gravava o tipo
da categoria (`saida`), e na fatura `saida` é estorno: cada compra abatia a
fatura e o gasto. O mesmo na aba "Resumo mensal" de Lançamentos
(`lancarConsolidado`). Corrigido com `tipoNaFatura` em
[`lancamentoRapido.ts`](src/utils/lancamentoRapido.ts), que também manda a
compra depois do fechamento para a fatura seguinte, como a FaturaCartao.
**Compras antigas gravadas assim continuam no banco como estorno**:
identificáveis por `id` `v-<número>` sem sufixo e `tipo: 'saida'` na
`fatura_data`. Corrigir exige SQL revisado pelo Guilherme.

**A gravação é por mês.** O `AppContext` guarda o objeto de cada mês como está
no banco e grava só os meses com identidade diferente (`mesesAlterados`, em
[`gravacaoPorMes.ts`](src/utils/gravacaoPorMes.ts)) — antes cada lançamento
regravava o histórico inteiro. Por tabela, uma fila: duas gravações do mesmo
mês nunca correm juntas. Falha não marca nada como gravado; tenta de novo em
5 s, 10 s... até 1 min, e na hora em que a conexão volta. Fechar a aba com
mês não gravado pede confirmação.

**Ao voltar para o app depois de 30 s fora, ele relê do banco** contas,
categorias, extratos, faturas e plano (`recarregarDoBanco`) — é o que impede a
aba velha do computador de gravar por cima do lançamento do celular. Não relê
com gravação pendente. Limite conhecido: duas janelas VISÍVEIS lado a lado não
disparam a releitura.

**O `IndicadorGravacao` diz se salvou**: "✓ Salvo", "Salvando…" (só depois de
meio segundo), erro e sem internet. Antes o erro ia só para o console.

`prova58` (15 invariantes): Quick Launch = Radar com controle negativo do
cálculo antigo, compra soma e o tipo antigo abate (controle), fechamento do
cartão e a virada do ano, e um lançamento grava um mês só.

**Fase 2: lançar em 5 segundos** (10/10/2026). Tudo pelo Quick Launch, sem
precisar da tela completa de Lançamentos:

- **Data**: Hoje / Ontem / outro dia (nunca futuro), por `dataDoLancamento`.
- **Parcelas no cartão**: `lancarNaFatura` grava como a FaturaCartao (id
  `<base>-<p>`, `parcelas`, `parcelaAtual`, só a 1ª consolidada, a partir do
  mês de fatura da compra). O valor digitado é o da PARCELA ("3× de R$ 179").
- **Variante**: o lançamento guarda `subCategoria` — a categoria é escolhida
  por id, não pelo nome.
- **"Último: R$ X"**: o lançamento mais recente da categoria, banco ou fatura.
  SAIU em 27/10/2026 (Guilherme: "as compras não se repetem"); não existia
  no computador.
- **Contas a pagar** (`ContasAPagarRapido`): a lista da Início
  (`contasAVencer`) com "Pagar" — grava `fixasConsolidadas` e, se o valor
  mudou, `fixasValorOverride`, na conta onde a fixa aparece
  (`contaDoPagamento`, em [`pagarConta.ts`](src/utils/pagarConta.ts)). A conta
  pode ser trocada, como o "Pagar de qual conta?" de Lançamentos.
- **Texto e voz** (`EntradaPorTexto`, **removido do Lançar em 10/10/2026** a pedido do Guilherme: repetia o Norte, que lança por conversa e voz; `interpretarLancamento` ficou sem uso na tela): "47 mercado nubank", "32,90 farmácia
  ontem", "350 em 3x no roxinho". `interpretarLancamento` roda no aparelho,
  sem IA nem custo, e só PREENCHE — a pessoa confirma. Variante só casa se
  for dita ou se for a única com o nome. Voz pelo reconhecimento do navegador.
- **Instalável**: `manifest.webmanifest`, ícones `icone-*.png` e `sw.js`, que
  guarda só o esqueleto do app (HTML, JS, CSS) — nada do Supabase.
- **Sem internet**: mês não gravado fica no `localStorage` do aparelho
  (`pendentesLocais.ts`) e volta na próxima abertura; o carregamento que
  falhou sem sinal tenta de novo quando a conexão volta. Se o mesmo mês mudar
  em outro aparelho antes, a cópia local vence — aceito. Abrir o app sem
  sinal ainda não mostra os dados (eles não ficam em cache).

`prova59` (26 invariantes).

**O celular ABRE no Lançar, e a Início abre com os valores escondidos**
(19/11/2026, Guilherme: "a pessoa vai acessar geralmente quando está
comprando alguma coisa"; "tem que aparecer o saldo oculto"). A primeira "/"
de cada abertura do app (e o destravar da `TelaBloqueio`) vai para
`/lancar`; depois, "Início" na barra é a Bússola (`AbrirNoLancar` em
`App.tsx`). O olho (`useValoresOcultos`) começa fechado a cada abertura e
ao destravar (`ocultarValores`); a escolha fica só na memória, não mais no
localStorage. No computador a "/" segue na Início, com o mesmo olho fechado.

**O olho da Início vale em Lançamentos e no Radar** (21/11/2026, Guilherme:
"todas as telas que têm saldo, quando o início estiver oculto, devem ser
ocultadas"). O estado mora em [`valoresOcultos.ts`](src/utils/valoresOcultos.ts),
sem React; os `fmt` de `NleShared`, `FcShared`, `AcShared`, os de
`radarCores`, `TotalDasDespesas`, `PartesDoGrupo`, `AcMobileView` e o aviso
de `revisaoDoPlano` devolvem "R$ ••••" com o olho fechado, e as páginas
assinam `useValoresOcultos` para redesenhar. Campos de edição e somas do
formulário usam o valor de verdade (`fmt` de `mobile/estilo`). Percentuais
dos anéis ficam à vista. Essas telas não têm olho próprio: abre-se na Início.
Fora do navegador (provas) nada se esconde. Prints em
`analises/ocultar-valores/`.
No mesmo dia (pedido dele: "precisa ter o olho para desocultar") as duas
telas ganharam o olho ao lado das setas do mês (`BotaoOlho` em
`mobile/ui.tsx`, o mesmo estado da Início), no computador e no celular; no
celular as setas desses topos têm 36px para caber em 360px.
**A linha da categoria no Radar do celular** (21/11/2026, pedido dele: o
nome era cortado ao lado do número): nome · variante com o selo
Fixa/Variável ao lado, embaixo o destaque (disponível / passou / a pagar) e
depois o "gastou X de Y". Nome nunca leva reticências, quebra a linha; no
computador também.
**Os quadros "Total" de Receitas e de Despesas SAÍRAM do Radar** (mesmo
dia, Guilherme: "já temos isso no mais detalhes"), no computador e no
celular; `TotalDasDespesas.tsx` foi apagado. As notas acima sobre o Total
das despesas são histórico; a régua (`balancoDoPlano`) segue na frase do topo.
No Radar do CELULAR os três saldos do topo (inicial, final planejado,
realizado) moram dentro do "Ver detalhes" (mesmo dia, pedido dele); o topo
fica com a frase do plano e o botão. O computador segue com eles à vista.

**Lembrete diário fica para depois**: notificação com o app fechado exige
push (chaves VAPID + um envio agendado no servidor).

**Fase 3: a Bússola** (10/10/2026). A "/" do celular deixou de ser o Quick
Launch e virou a tela que responde as quatro perguntas do dia
([`Bussola.tsx`](src/pages/Bussola.tsx)):

1. Quanto ainda posso gastar? — a folga do `HeroSaldo` (`ritmoDoMes`).
2. Vou fechar no azul? — o número grande, `memoriaDoRadar().fechamento`,
   com "como cheguei nesse número" abrindo a `MemoriaSaldo`.
3. O que vence e tenho saldo? — `ContasAPagarRapido` com "Pagar", e a linha
   "R$ X a pagar e R$ Y hoje no banco: faltam R$ Z". **Mudou para o Lançar**
   (ver "O Lançar começa pela categoria"); na Bússola fica o aviso "N contas
   a pagar" com "Pagar", que abre `/lancar#contas`.
4. Onde estou saindo do plano? — o `EstouradasCard` da Início.

Tudo por [`bussolaDoMes`](src/utils/bussolaDoMes.ts), que só chama as
funções da Início do computador. Avisos ali são só os que nenhum quadro
responde (mês negativo à frente, parcela acima do plano): contas, "passou" e
ritmo têm quadro próprio. A frase do status (`STATUS_HERO`, `statusDoMes`)
saiu da Dashboard para [`statusHero.ts`](src/components/inicio/statusHero.ts),
e as duas telas a usam.

- **Rotas só do celular**: `/lancar` (o Quick Launch, sem o CompassCard e sem
  a lista de contas, que foram para a Bússola) e `/posso-comprar`. No
  computador elas redirecionam para Lançamentos e para o Simulador.
- **Barra de baixo**: Início · Radar · **+** (`/lancar`) · Posso comprar? ·
  Mais. "Mais" abre Planejamento, Lançamentos completos, Análises, Simulador e
  Configurações. Decisão do plano mobile: Plano e Config são de sentar e
  pensar, mais do computador.
- **Posso comprar?** ([`PossoComprar.tsx`](src/pages/PossoComprar.tsx)): valor,
  parcelas e como paga; a conta é `simularCompra` e a resposta é o MESMO
  `Resposta` da aba Compra do Simulador (agora exportado). Comparar formas de
  pagamento e incluir no plano continuam no Simulador.
- **Radar do celular**: cada linha mostra o `destaqueRadar` ("resta R$ X",
  "passou R$ Y", "✓ pago", "a pagar") e o grupo o `destaqueDoGrupo`, como no
  computador; "Ajustar plano" na linha aberta (o mesmo `AjustePlanoRadar`);
  a faixa de revisão do plano; e o saldo previsto abre a memória de cálculo.
  **O realizado da linha agora inclui dinheiro** (`cd.total`): antes era banco
  + cartão, e gasto em espécie sumia no celular.
- **Simulador, resposta no card azul**: os quadradinhos do mês a mês tinham
  fundo branco com texto branco, e o placar "Sem a compra · Comprando ·
  Diferença" usava tons de fundo claro. Agora tudo na paleta de fundo escuro
  (`#fecaca` para negativo), e no celular o placar cabe em 375 px.
- Atalhos do PWA: Lançar (`/lancar`), Posso comprar?, Radar.

`prova60` (18 invariantes): cada resposta da Bússola = a função da Início,
avisos sem repetição (com controle da lista completa), `statusDoMes` = a
regra antiga da Dashboard em 64 combinações, e o dinheiro no realizado.

**Abrir sem internet** (10/10/2026). A cada carregamento, e a cada gravação
confirmada, o `AppContext` guarda no IndexedDB as linhas do banco, no mesmo
formato da consulta ([`copiaLocal.ts`](src/utils/copiaLocal.ts)); extrato e
fatura pelos meses que o BANCO confirmou (`noBanco`), nunca os pendentes.
Sem internet (ou depois da 4ª tentativa) o `loadData` abre com essa cópia na
hora, somando os pendentes do `localStorage`, e o `IndicadorGravacao` diz
"Sem internet · dados de 10/10 às 14:32".

- **Na cópia só se gravam lançamentos** (extrato e fatura, por mês).
  Contas, categorias, plano e preferências NÃO: `saveContas` e companhia
  regravam a lista inteira e apagam o que não está nela — a partir de uma
  cópia velha, apagariam no banco a conta criada em outro aparelho.
- **Volta ao banco sem tirar a tela** (`sairDoModoAparelho`): no evento
  "online", ao voltar para o app e a cada 30 s. Lê em segundo plano, espera
  as gravações em curso e troca; sem mesclar as contas da memória (são as da
  cópia).
- Sair da conta apaga as cópias.

`prova61` (14 invariantes, no Chromium, com o AppContext de verdade e um
Supabase de mentira): abre sem internet em menos de 5 s com a cópia, lança
offline, e ao voltar a conta criada em outro aparelho continua no banco, o
lançamento chega e a preferência mudada na cópia não foi gravada.

**Lembrete das 21h** (pronto, desligado até a configuração). Função
[`lembrete-diario`](supabase/functions/lembrete-diario/index.ts), regras em
`regras.ts`: conta vencendo amanhã ("Amanhã vence: Aluguel · R$ 2.200,00")
vem primeiro; sem lançamento hoje, "Lançou seus gastos de hoje?" (abre
`/lancar`); tudo em dia, nada. Uma notificação por aparelho por dia. O
servidor não refaz a conta do saldo: o app grava em `push_inscricoes` a lista
`contasAVencer` a cada mudança, em qualquer aparelho (`SincronizarLembrete`,
no `AppShell`). O convite fica na Bússola (`LembreteDiarioCard`), só com
`VITE_VAPID_PUBLIC_KEY` configurada; no iPhone fora do app instalado, explica
que precisa instalar. Passos de configuração no cabeçalho do `index.ts` e na
migração `014_lembretes_e_uso.sql`.

**Medição de uso** (`uso_lancamentos`, migração 014): a cada gravação, quantos
lançamentos NOVOS (ids que o banco não tinha, `lancamentosNovos`) e de qual
aparelho. Falha nunca atrapalha a gravação. Consultas:

```sql
-- % de lançamentos pelo celular, por semana
select date_trunc('week', dia) semana,
  round(100.0 * sum(quantidade) filter (where dispositivo = 'celular') / sum(quantidade), 1) pct_celular
from uso_lancamentos group by 1 order by 1;
-- dias com lançamento por semana, por usuário
select user_id, date_trunc('week', dia) semana, count(distinct dia) dias
from uso_lancamentos group by 1, 2 order by 2, 1;
```

`prova62` (18 invariantes): dia em São Paulo com o servidor em UTC (e a
virada do ano), "lançou hoje" com a compra no cartão na fatura seguinte, as
quatro mensagens, e a contagem de lançamentos novos.


**Redesenho do celular no padrão dos apps de banco** (10/10/2026). Pedido do
Guilherme: "frio, letras pequenas, muito texto". Só desenho; nenhum número
mudou (`prova58`–`60` seguem verdes).

- **Kit** em [`components/mobile/ui.tsx`](src/components/mobile/ui.tsx)
  (`Cartao`, `TituloCartao`, `Linha`, `Atalho`, `Pilula`) e
  [`estilo.ts`](src/components/mobile/estilo.ts) (medidas `M` e o olho
  `useValoresOcultos`). Letra: corpo 15, título 17, legenda 13; **nada abaixo
  de 12 no celular**. Toque de 44 px. Fundo `#f2f5fc`, cartões brancos com
  sombra azulada e cantos de 20, ícone da categoria num círculo com a cor dela.
- **Topo azul** `#0f2878 → #1e40af` (a regra do `#1e40af`), com um número só:
  na Bússola "Ainda dá para gastar"; no Radar "Quanto tenho hoje".
- **Bússola**: olho que esconde os valores (preferência do aparelho, em
  localStorage), atalhos redondos (Lançar · Pagar contas · Posso comprar? ·
  Radar), avisos em uma linha com botão, "Contas da semana" com a etiqueta
  "✓ saldo cobre" / "faltam R$ X" no lugar da frase, e "Passou do plano" em
  lista. O cartão grande "Posso comprar?" virou atalho.
- **Lançar**: saiu a faixa "Despesas hoje · Mês · Dia" (9 px); o gasto do dia
  virou uma linha no topo. Grade com ícone em círculo e nome em 14.
- **Radar**: saíram marca, seletor de ano (as setas do mês viram o ano) e a
  faixa "Quanto tenho"; a linha põe nome e destaque juntos e o "gastou X de Y"
  embaixo, inteiro. **Bug corrigido junto**: o conteúdo era flex em coluna e os
  cartões (overflow hidden) encolhiam até caber na tela, cortando as linhas;
  agora é grade.
  A grade num filho `flex:1` de uma caixa de `100vh` com `overflow:hidden`
  travou a rolagem (sem `minHeight:0` o filho cresce do tamanho do
  conteúdo e a caixa corta). Corrigido no mesmo dia: a PÁGINA rola, como na
  Bússola.
- **Radar: grupos em acordeão, fechados por padrão**, como no computador
  (pedido do Guilherme, mesmo dia). O cabeçalho do grupo leva o
  `destaqueDoGrupo`, uma barra na cor da faixa (`RADAR_COR_CLARO`) e
  "R$ X de R$ Y"; recolhido, o Radar vira um painel de barras. "Outras"
  também tem cabeçalho e fecha.
- **Barra de baixo**: rótulos 12 px, "Posso comprar?" virou "Comprar?" para
  caber, "+" de 58 px.

**O topo da Bússola é o resumo do mês** (pedido do Guilherme em 10/10/2026:
"'passou do plano em' fica muito estranho"). Na ordem: **saldo atual**
de bancos e dinheiro (`b.saldoHoje`, o "Saldo atual" do Radar); **saldo
final previsto** (`b.fechamento`) com os três cenários ali mesmo e "como
cheguei nesse número"; e o cartão **"Outubro até agora"**, previsto ×
realizado de receitas, despesas e resultado (os totais de
`useMesDaInicio`, os mesmos do Radar). A folga da variável (`ritmoDoMes`)
virou uma linha no pé desse cartão. Sem plano no mês, a coluna Previsto
fica vazia.

**O Lançar começa pela CATEGORIA, depois o MÊS, depois a forma de pagar**
(pedido do Guilherme em 10/10/2026: "ficou meio confuso devido a seleção de
contas"). Saiu o cartão "Trocar conta" do topo. Tocar na categoria abre dois
quadros, este mês e o próximo, com o disponível (`totaisDoMes`, as linhas do
Radar; o próximo já tem as parcelas lançadas). Tocar no mês lista Banco,
Cartão e Dinheiro — só o que faz a compra de HOJE contar naquele mês
(`formasDoMes` em [`lancarPorMes.ts`](src/utils/lancarPorMes.ts)):

- banco e dinheiro: só este mês (o gasto é de hoje);
- cartão: no mês em que a fatura que recebe a compra VENCE
  (`mesDoGastoNoCartao`, a mesma regra de `construirRealizadoMes`). Cartão
  que já fechou só aparece no próximo mês — decisão do Guilherme no card:
  "Só cartões fechados" no próximo mês, sem banco nem dinheiro com data
  futura. Sem cartão fechado, o quadro do próximo mês é só consulta.
- receita não vai para cartão e só tem o quadro deste mês.

Uma forma só pula direto para o valor. Agora há **dinheiro** no Lançar
(`dinheiro-AAAA-MM`, `formaPagamento: 'dinheiro'`), que antes não existia.
O gasto de hoje no topo soma bancos, dinheiro e cartões (`gastoDeHoje`). A
grade mostra as categorias e UM "adicionar". Embaixo dela, as **Contas da
semana** (`ContasAPagarRapido`), que saíram da Bússola. `prova69` (22
invariantes): para três cartões (aberto, fechado, vence no mês seguinte) a
compra cai no `construirRealizadoMes` exatamente no mês prometido, e o
controle do dia do fechamento.
**O mês saiu: agora é DÉBITO ou CRÉDITO** (26/10/2026, Guilherme: com o
cartão fechado a compra ia para dezembro, e "outubro / novembro"
confundia). Tocar na categoria abre dois quadros: **Débito** (banco ou
dinheiro, com o disponível da categoria neste mês; tocar lista as contas
com o saldo) e **Crédito** (o disponível da categoria em cada mês em que
caem as faturas: o mês em que a fatura que recebe a compra de hoje VENCE;
com um cartão já fechado são dois meses). Tocar no Crédito abre um cartão
por mês, "Fatura de [mês]" com o disponível, e embaixo os cartões que
vencem nele; tocar no cartão vai ao valor (mesmo dia, pedido dele).
Receita mostra só "Banco ou dinheiro". `bancosDoDebito` e
`cartoesDoCredito` em `lancarPorMes.ts` (o `formasDoMes` saiu); o parágrafo
acima sobre os quadros de mês é histórico. `prova98` (10). Sem equivalente
no computador: lá o lançamento é Lançamentos, por conta.
**No crédito do Lançar, o valor é o TOTAL da compra** (27/10/2026, pedido do
Guilherme). Digita-se o total e escolhe-se À vista a 24×; a divisão é ao
centavo e a sobra vai na 1ª parcela (100 em 3× = 33,34 + 33,33 + 33,33),
por `dividirParcelas` em `lancamentoRapido.ts`; embaixo, "1ª de R$ X e N× de
R$ Y · total R$ Z". O computador não mudou (pedido dele), e o Norte segue
lançando pelo valor da parcela. A nota da Fase 2 sobre o valor da PARCELA é
histórico. `prova99` (10).
**Lançar por voz no Lançar do celular** (24/12/2026, pedido do Guilherme).
O botão "Lançar por voz" ouve UMA frase e PREENCHE os passos de sempre
(categoria, conta ou cartão, valor, dia, parcelas); só o "Registrar" grava. O
que faltar, a tela pergunta; empate de categoria mostra as opções, nunca
escolhe; conta fixa manda para "Contas da semana". Sem IA: a frase é lida no
aparelho (`interpretarLancamento.ts`), e a descrição já lançada ensina a
categoria. A transcrição é do navegador (Google ou Apple; está na política de
privacidade). No iPhone ela pode calar sem erro (WebKit 321436): por isso o
tempo de espera e o campo "Ou escreva aqui". `LancarPorVoz.tsx`; `prova149` (55).
No mesmo dia (pedidos dele): o "+" da barra já abre a voz ouvindo
(`state.voz`, apagado do histórico ao abrir; sem reconhecimento no navegador,
abre nos atalhos), com "Escolher nos atalhos" na folha. E a voz CONSULTA:
"quanto tenho no mercado?" abre a categoria no quadro do disponível, débito e
crédito, sem lançar (`consulta`); a frase seguinte pode dizer só o valor.
A consulta também RESPONDE falando (mesmo dia, pedido dele), com a voz do
próprio celular e os números do quadro; só na pergunta, nunca ao lançar, com
"Ouvir de novo" e "Desligar a fala" (guardado no aparelho). `respostaFalada.ts`.
**Lançar por voz virou CONVERSA** (mesmo dia, pedido dele, depois de a fala
funcionar no Samsung com a voz do Google: "lançar supermercado", "crédito
XP", "50"). O app diz o disponível, pergunta em voz alta só o que falta
(débito ou crédito, qual conta ou cartão, valor) e volta a ouvir sozinho
quando termina de falar. No fim lê tudo de volta, "Posso lançar?", e o "sim"
falado grava como o "Registrar"; "não, foi 60" corrige, "cancelar" fecha.
Depois de três respostas sem entender, espera o toque; tocar na tela encerra a
escuta. Revê o "só na pergunta, nunca ao lançar" e o "só o Registrar grava".
`conversaLancamento.ts`, `useEscuta.ts`; `prova149` (89).
**Ajuda dos comandos de voz** (27/12/2026, pedido do Guilherme). No Lançar, o
botão "Lançar por voz" ficou baixo (44px), na largura toda até o "?" ao lado, sem a frase embaixo; o "?"
abre "O que falar": valor, categoria, forma, banco ou cartão, confirmar, as
palavras que valem e um exemplo com a categoria e o cartão da pessoa
(`comandosDaVoz.ts`; a `prova149` confere que a voz entende cada uma: palavra
nova na ajuda entra lá). Para a ordem funcionar, "lançar 50" sem categoria agora
pergunta "Em qual categoria?" em voz alta e ouve (`juntarCategoria`); antes só
o toque na lista servia.
**No máximo 9 atalhos no Lançar do celular** (27/10/2026, pedido do
Guilherme): a grade 3 × 3 cabe na tela. Com 9, o "adicionar" some; no
Editar, "N de 9 atalhos" e as outras ficam travadas até desmarcar uma.
Quem tinha mais fica com os 9 primeiros em ordem alfabética (`MAX_ATALHOS`
em `QuickLaunch.tsx`); categoria nova só vira atalho se houver vaga.

**O Planejamento no celular é tela própria** (`PlanMobile`, 11/10/2026,
pedido do Guilherme: "precisa ser revisada"). Antes era a Grade espremida:
faixa anual cortada, cinco botões de ferramenta antes de qualquer número,
cartões de mês com valores cortados ("R$ 5.8") e o modal do mês com uma
coluna, rodapé azul por cima das categorias e "Ano inteiro" mostrando só
janeiro. Agora: topo azul com a sobra planejada do mês escolhido, os meses em
pílulas, "Saldo de [mês]" (começa com / termina com / fechou em / meta), as
categorias do mês na própria página com a célula de sempre
(`PlanCelulaEditavel grande`: campo de 16 px, senão o iPhone dá zoom), "[ano]
mês a mês" e as ferramentas num cartão fechado. Sem modal no celular.
No mesmo dia, dois pedidos dele: **cada grupo é um cartão próprio, fechado,
com o total do mês**, e dentro dele **a categoria mãe abre as variantes**
("o planejamento inicial é na categoria"). A mãe tem o valor editável; as
variáveis aparecem com a parte delas nos itens da mãe (ou "—"), e as fixas
com o valor próprio, editável. Sem mãe (Financiamento · Casa e · Civic), a
família só agrupa e mostra a soma. Nenhum
número novo: `previsto` e `dadosPrevistoFinal`, os mesmos da Grade, e o
mesmo `handleSave`. O computador não mudou.

**O Norte está DESLIGADO desde 17/10/2026** (pedido do Guilherme): a chave
do Gemini é do plano gratuito, cujos termos deixam o Google usar o conteúdo
enviado — o resumo financeiro da pessoa. Volta com uma conta paga.
`NORTE_ATIVO` em [`norteAtivo.ts`](src/utils/norteAtivo.ts): desligado, `/norte`
cai na "/", a barra de baixo mostra "Comprar?" (Simulador) e somem o cartão da
Sidebar, as perguntas do "?" e o botão de Preferências. O código fica. Para
religar: `true` ali e o parágrafo do Google na política de privacidade. As
notas abaixo descrevem o Norte ligado.

**O Norte virou tela própria (`/norte`) e passou a saber os números do app**
(10/10/2026, pedido do Guilherme: "temos que melhorar muito o agente"; o
WhatsApp foi descartado por ele). Antes o contexto que ia para o Gemini era
montado no `NorthAgent` com contas próprias, e todas discordavam do app: o
saldo era o de CADASTRO da conta, as despesas eram só o extrato (sem cartão,
sem dinheiro, sem fixa, com transferência como gasto) e o plano vinha sem
realizado.

- **Contexto**: [`contextoNorte.ts`](src/utils/contextoNorte.ts).
  `dadosDoNorte` chama `bussolaDoMes`, `construirRealizadoMes` +
  `totaisDoMes`, `saldoRealizadoConta` e `comparativoMensal`;
  `contextoNorte` só escreve em texto, sem soma nova. O prompt
  (`SYSTEM_NORTE`) proíbe o Gemini de calcular: ele cita os números prontos.
- **Botões**: o Norte termina a resposta com `[[radar]]`, `[[lancar]]`… e a
  tela desenha "Ver no Radar" (`separarAcoes`, lista fechada `ACOES_NORTE`).
- **Tela** ([`Norte.tsx`](src/pages/Norte.tsx)): abre com o resumo do dia
  calculado no aparelho (sem IA), perguntas prontas conforme a situação
  (`sugestoesDoNorte`), voz, e a conversa guardada no localStorage por
  usuário (últimas 40). Lógica em `components/norte/useNorte.ts`.
- **Onde**: na barra de baixo no lugar de "Comprar?" (escolha do Guilherme);
  "Posso comprar?" ficou no atalho da Início e no "Mais". No computador, o
  cartão do Norte na Sidebar abre a mesma tela. O botão flutuante 🧭 e o
  painel (`NorthAgent`, `NorthPanel`, `NorthMessage`) saíram.
- `prova63` (23 invariantes), com controle negativo da conta antiga.

**Fase B: o Norte faz, a pessoa confirma** (10/10/2026). Lançar, marcar
conta como paga e simular compra. O Norte escreve um pedido no fim da
resposta (`[[fazer:lancar valor=… categoria=<id> conta=<id> …]]`), a tela
mostra um cartão com o que vai acontecer, e **só o toque em "Confirmar"
grava**. Regras em [`acoesNorte.ts`](src/utils/acoesNorte.ts):

- **Pedido no texto, não function calling**, de propósito: a função
  `north-chat` não mudou (nada a publicar no Supabase) e a validação fica no
  aparelho, contra o cadastro. Id inexistente, categoria desativada, valor
  inválido, data no futuro, parcelado fora do cartão ou conta fora da lista
  de contas a pagar: recusa, e o cartão diz por quê. Nunca chuta.
- **Grava pelos caminhos das telas**: lançamento por `lancarNoExtrato`
  (extraído do Quick Launch, que passou a usá-lo) e `lancarNaFatura`;
  pagamento por `contaDoPagamento` + `confirmarPagamento`, o "Pagar" da
  Bússola. Simular é a MESMA `simularCompra` e a mesma `Resposta` da tela
  Posso comprar — o Gemini não diz se cabe.
- O estado do pedido ("✓ Lançado", "Cancelado") fica na conversa guardada:
  recarregar não oferece o mesmo pedido de novo, e o Gemini recebe no
  histórico se a pessoa confirmou ou cancelou.
- `prova64` (23 invariantes): leitura e recusas, e que o lançado aparece no
  Radar e na folga e a conta paga sai das contas a pagar.

**Fase C: o Norte puxa conversa** (10/10/2026). Ao abrir, sem pergunta e sem
IA, ele diz o que importa hoje ([`norteProativo.ts`](src/utils/norteProativo.ts),
`conversaDoDia`, tudo da `bussolaDoMes`): conta atrasada, que vence hoje ou
amanhã (com "Marcar como paga", o mesmo cartão de confirmação da Fase B),
o resto da semana, saldo que não cobre as contas, variável que passou ou está
acelerada, a categoria mais estourada, mês negativo à frente e, a partir das
18h, "ainda não vi gastos de hoje" (`lancouHoje`, a regra do lembrete das
21h, com a data da COMPRA na fatura).

- **Selo** no ícone do Norte na barra de baixo: quantos itens IMPORTANTES de
  hoje ainda não foram vistos (`useSeloNorte`). Abrir a tela marca como visto
  (localStorage por usuário e por dia); item importante novo acende de novo.
  A Bússola da barra é guardada por identidade dos dados (`bussolaDeHoje`),
  para não refazer a série a cada troca de tela.
- **Aviso de versão nova** (`AvisoNovaVersao`, no `AppShell`): o app aberto
  não recarregava depois de uma publicação, e o Norte seguiu dizendo "não
  consigo lançar" horas depois da Fase B. Ao voltar para o app e a cada 5 min
  ele compara o script do `index.html` publicado com o que está rodando.
- `prova65` (28 invariantes).
**A barra de baixo do celular é Início · Lançamentos · + · Radar · Mais**
(23/10/2026, pedido do Guilherme: "o menu arrasta no mobile não ficou
legal"). De 18 a 23/10 a barra teve Plano no lugar do Mais e o resto abria
ARRASTANDO a barra para cima; o arrastar saiu. O "Mais" abre a folha com
Planejamento, Simulador, Investimentos (em breve), Configurações e Indicar
amigos (o Norte quando religado). As notas abaixo sobre "Comprar?" e Norte
na barra são histórico.
A barra é AZUL (`var(--cx-azul)`, linha ciano em cima) com ícones e rótulos
brancos: ativo branco em negrito com o ponto, inativo a 75% (28/10/2026,
pedido do Guilherme: "menu celular, fundo azul e ícones branco").

**Lançamentos no celular, no padrão dos apps de banco** (12/10/2026, pedido
do Guilherme: "o mesmo trabalho que fizemos na tela de Início e Quick"). O
congelamento de Lançamentos foi aberto por ele SÓ para o desenho: nenhuma
conta e nenhuma gravação mudaram — a lista do dia repete, linha a linha, a
conta do `NleExtrato`, e toda ação chama as mesmas funções da página.

- **Topo azul** (`#0f2878 → #1e40af`) com "Lançamentos", as abas Banco ·
  Cartão · Dinheiro · Total em controle segmentado, as contas em pílulas, o
  mês e o número grande: "Saldo no app" (o antigo "Sistema", com tudo o que
  está lançado no mês), e embaixo "No Sicredi: R$ X" com "✓ Confere" ou a
  diferença — tocar abre a mesma caixa de saldo. A página inteira rola.
- **Banco e Dinheiro** (`NleExtratoMobile`): só aparecem os dias com
  movimento e HOJE. Cada dia é um título ("12/10 segunda · saldo R$ X" — dd/mm, pedido dele, porque o mês do topo sai da vista ao rolar —, ou
  "previsto" no futuro) com "+" e um cartão branco com as linhas (ícone em
  círculo, nome, legenda, valor). Fixa tem o círculo de "paga" de 30 px.
  O formulário virou FOLHA que sobe de baixo, com o campo Dia sempre à vista
  (é como se lança num dia que não aparece) e "Excluir lançamento" dentro
  da edição — o ✕ da linha saiu. Receita `#15803d`, despesa `#b91c1c`,
  previsto `COR.textoSuave`.
- **Cartão** (`FcMobileView`): o topo azul segue com "Fatura de novembro",
  o total e os chips de fechamento e vencimento; um cartão com Planejado ·
  Faturas · Disponível; "Nova compra" e a lista no mesmo desenho. A barra
  fixa do total e a de "Adicionar" saíram (o total está no topo).
- **A lista da fatura é por DATA DA COMPRA, a mais recente no topo**, e no
  mesmo dia o último lançado no topo (`compararNaFatura`, celular e computador). Pedido dele no mesmo
  dia: lançando a fatura, a ordem de digitação embaralhava as datas.
  Desde 24/10/2026 (pedido dele) a lista é AGRUPADA por dia da compra,
  como o Banco: título "15/10 quinta" com o total do dia e um card com
  borda `#93c5fd`; a data saiu da linha. E cada dia de Banco e Dinheiro
  ganhou a borda do Radar (`#1d4ed8` hoje, `#93c5fd` os outros).
- **Conferir a fatura com o banco** (28/10/2026, pedido do Guilherme:
  lançando o que ficou para trás, "preciso descobrir o que falta lançar").
  O título do dia diz quantas compras tem ("quinta · 3 compras"), para
  achar o dia que não bate com o banco, e cada compra tem uma bolinha de
  CONFERIDA (verde `#15803d` com ✓), com "3 de 6 conferidas com o banco" e
  "Desmarcar todas" no topo da lista, no computador e no celular. A marca
  mora no mês da fatura (`conferidos[id]`), não no lançamento: membro da
  conta compartilhada também marca, e a parcela de cada mês se confere à
  parte. Nenhum número muda. Regras em
  [`conferirFatura.ts`](src/utils/conferirFatura.ts); `prova102` (9).
  **A bolinha vale para a compra PARCELADA inteira** (06/11/2026, Guilherme:
  "as outras parcelas já devem aparecer confirmadas"): marcar ou desmarcar
  qualquer parcela marca ou desmarca todas, cada uma no mês dela
  (`alternarConferidaDaCompra`). No mesmo dia: mudar a quantidade de
  parcelas na 1ª, ao editar, refaz a série (`refazerSerieDeParcelas`; antes
  ficava "de 6" sem número e sem as seguintes). `serieDeParcelas.ts`; `prova118`.
  A bolinha marcada ANTES dessa regra ficava só naquela parcela; desde
  21/11/2026 (relatado por ele) a carga marca a compra inteira e grava
  (`propagarConferidasDasCompras`); desmarcar segue tirando de todas. `prova124`.
  **O quadro do banco diz de onde vem o valor** (06/11/2026, Guilherme: um
  valor digitado antes de uma compra nova lia como "a mais no Compass").
  Título "Fatura no [cartão]" e embaixo "valor manual" (digitado em
  "Informar o banco") ou "valor conferido" (soma das bolinhas), com só
  "diferença de R$ X" ou "✓ igual ao Compass". No computador o modo vai no
  título ("Fatura no XP · manual"). `faturaInformadaEm`/`faturaInformadaTotal`
  guardam quando foi digitado (o "Pular" não mexe); `prova119`.
- **As bolinhas são a conferência da fatura** (30/10/2026, ideia do
  Guilherme). O botão "No [cartão]" do celular e o 5º card do computador
  mostram "Conferido com o banco R$ X" e "falta conferir R$ Y" (total do
  Compass − compras com bolinha; estorno abate), enquanto houver compra sem
  bolinha. Tudo conferido: "✓ tudo conferido"; com o valor do banco
  informado, volta a comparar com o banco ("falta lançar", "✓ igual ao
  Compass"). A janela do valor só abre sozinha em dois momentos, escolha
  dele no card: tudo conferido ("Tudo conferido! Quer comparar com o total
  do banco?") ou fatura FECHADA antes do vencimento; uma vez por dia e de
  novo só se o total mudou. Tocar continua informando a qualquer hora. O
  valor do banco é o único que acha a compra nunca lançada.
  `conferenciaDaFatura` em `conferirFatura.ts`, `momentoDePerguntar` em
  `pedirValorDaFatura.ts`; `prova108` (10), `prova105` (15).
  **A janela do valor NÃO abre mais sozinha** (02/12/2026, Guilherme: "não
  quero mais essa tela, somente quando clicar"). Nem com tudo conferido nem
  com a fatura fechada: só o botão "Informar fatura" / "Alterar valor" do
  card "Fatura no [cartão]" a abre, no computador e no celular. As notas
  acima sobre a janela que abre sozinha são histórico; `momentoDePerguntar`
  e `pedeValorDaFatura` ficam (a `prova105` os lê), sem tela que os chame.
- **"Desmarcar conferidas" voltou** (02/12/2026, Guilherme: "caso o usuário
  queira conferir do zero"; "marcar todas não deve existir"). No topo da lista
  da fatura (computador e celular), só com compra conferida: "Desmarcar
  conferidas (N)", confirmação ("Nenhum valor muda") e depois "Desfazer" por
  30 s na mesma fatura. A parcelada perde a marca em todas as parcelas.
  `desmarcarConferidasDaFatura` / `voltarConferidas` em `serieDeParcelas.ts`;
  `prova140` (12). NUNCA criar "Marcar todas".
- **Compass e banco LADO A LADO no topo da fatura** (31/10/2026, pedido do
  Guilherme). "Lançado no Compass" (com "falta conferir R$ X" / "✓ tudo
  conferido") e "Fatura no banco" / "No [cartão]" (com a diferença, mesmo
  antes de conferir tudo), no celular em duas caixas e no computador em
  dois cartões (no computador, a barra azul do rodapé "Total lançado no
  Compass" saiu no mesmo dia, pedido dele: o cartão já mostra); o cartão "Status" saiu: "Aberta / Fechada / Paga" fica AO
  LADO DO MÊS (pílula junto do seletor no computador; no celular, na linha
  "Fatura de [mês] · Aberta", no lugar do "vence", que já está no botão
  "Vence dia N"). `faturaLadoALado` em `conferirFatura.ts`; `prova108`.
  **Sem o valor do banco, a caixa da direita é "Conferido"** (02/11/2026,
  Guilherme: "os conferidos já iriam somar e mostrar se falta algo"): a
  SOMA das compras com bolinha e "falta conferir R$ X" / "✓ tudo conferido";
  a do Compass diz "total das compras no cartão [nome]". Tudo conferido, a janela pergunta o
  valor do banco; informado, a caixa volta a ser "No [cartão]" com a
  diferença (e o "falta conferir" passa para a caixa do Compass).
- **Categoria é obrigatória: com ela vazia, o Tab não sai do campo**
  (28/10/2026, pedido do Guilherme), nos formulários de Banco, Dinheiro e
  Cartão do computador; a borda pisca em vermelho. Shift+Tab volta.
  `segurarTabSeVazio` em [`campoObrigatorio.ts`](src/utils/campoObrigatorio.ts).
- **O "+" de cada dia substituiu o botão grande** (29/10/2026, pedido do
  Guilherme: "para ganhar espaço"). No celular saíram "Novo lançamento"
  (Banco e Dinheiro) e "Nova compra" (Cartão); o "+" de cada dia virou a
  bolinha azul com brilho (`BotaoMais`, também no computador). No Cartão,
  HOJE aparece sempre na fatura que recebe a compra de hoje
  (`mesDaFaturaDaCompra`), com "Nenhuma compra hoje ainda", e o "+" de um
  dia abre a compra já com a data dele. Mês ou fatura sem nada tem o "+"
  no aviso de vazio. No mesmo dia saiu o "N de M conferidas com o banco"
  (e o "Desmarcar todas"), no computador e no celular: "não vejo
  funcionalidade". A bolinha de cada compra fica.
- **"Conciliação" saiu das telas** (22/10/2026, pedido do Guilherme:
  "pense em algo para ficar mais claro"). No computador, Banco, Dinheiro e
  Cartão têm um quinto cartão do mesmo tamanho dos outros: "Saldo no banco",
  "Saldo em dinheiro" ou "Fatura do cartão", com o valor informado, a
  diferença em palavras, a mesma nos três ("✓ igual ao Compass", "falta
  lançar R$ X", "R$ X a mais no Compass") e a pílula "✎ Informar" /
  "✎ Alterar". O rodapé da fatura diz "Total lançado no Compass — [mês do
  vencimento]". No celular, "Saldo no app" virou "Saldo no Compass", com a
  mesma frase da diferença.
- **Total** ganhou só o topo novo: o conteúdo espera virar painel.
- **O extrato de Banco e Dinheiro é DECRESCENTE** (22/10/2026, pedido do
  Guilherme: "como no app do banco"), no computador e no celular: do último
  dia para o primeiro e, no dia, o último lançado no topo. No mês corrente,
  os dias depois de hoje ficam num acordeão fechado "Lançamentos futuros · N
  previstos", acima de hoje; quando o dia chega, a conta sai dele. Uma versão
  só decrescente, com os futuros soltos acima de hoje, foi recusada no mesmo
  dia. No celular a tela abre no TOPO (saldo à vista), sem rolar até hoje.
- Computador não mudou (`if (isMobile)` antes de tudo).

**Lançamentos e Planejamento no celular, 13/10/2026** (pedido do Guilherme).
Lançamentos: no "Mais" o nome é "Lançamentos", como no computador; a aba
"Total" saiu do celular (abas e assistente); o mês anda pelas setas AO LADO
DO TÍTULO, como o ano no Planejamento (no Cartão as setas andam a fatura), e
a linha do mês no meio do azul saiu. O avatar de sair saiu desse topo. O
Radar do celular ganhou o mesmo título "Radar" com o mês nas setas; o "dia X
de Y" foi para o rótulo do saldo.
No topo do Radar do celular (06/11/2026, pedido do Guilherme: "não é sempre
que o usuário rola até o fim"), "Mês termina com" é uma faixa translúcida
LOGO ABAIXO do "Quanto tenho hoje" (nos outros meses, logo abaixo do
título), com o cenário e "como cheguei", que abre a memória ali mesmo; a
caixa do pé da tela saiu. O saldo inicial NÃO aparece no topo (pedido dele:
uma versão com ele lado a lado foi recusada); fica na 1ª linha da memória.
O "Saldo do mês" dos outros meses saiu. Mês negativo: faixa vermelha.
No mesmo dia (pedido dele) saiu do Radar do celular a frase "Ainda dá para
gastar" (`ResumoRadarFaixa`), como já tinha saído do computador.
Ainda no mesmo dia (Guilherme: "não estimular o uso do cartão"; "fixa é a
pagar, porque é fixo; variável é planejado, pode acontecer ou não"), a
memória do saldo (`MemoriaSaldo`, Radar, Início e Lançamentos) junta
"Compras que faltam no cartão" e "Gastos variáveis a realizar" numa linha
só: **"Despesas variáveis planejadas"**, "O que está previsto para as
contas variáveis". Evitar "gastar" / "tem para gastar" nesses textos: o
termo deve estimular a economia. O motor segue separando cartão e banco
(`faturaEstimada`, `variaveisARealizar`); nenhum número mudou.
Planejamento: o topo traz a resposta do ANO (`PlanResumoAnual compacto`, as
miniaturas em 2 × 2), embaixo o gráfico "Com quanto cada mês termina"
(`GraficoAno`; tocar na coluna escolhe o mês, o valor do mês escolhido fica
no título porque não cabe em cima da coluna), o cartão do mês, e os grupos
no desenho do cardápio do Radar: valor em 22px e barra AZUL com a parte do
grupo na seção — não verde/vermelho, que no Radar dizem dentro/passou.
Aberto, borda `#93c5fd` e categorias na faixa `#eaf1fd`. Saíram as pílulas
dos meses e a lista "mês a mês". Nenhum número novo.
No mesmo dia, pedido dele: o cartão do mês é o MESMO da Grade do computador
(nome, ATUAL/✓, "termina com"/"fechou com", "+ R$ X de sobra" ou "▲/▼ acima",
meta guardar), com setas dos lados que atravessam o ano; os grupos só
aparecem ao tocar no cartão ("Ver os grupos do mês"), como o clique abre o
modal no computador. Saíram "Começa com" e a linha da meta do cartão antigo.
**Regra dele, ainda no mesmo dia: "o que tem no web precisa ter no mobile,
nem mais nem menos".** O `PlanMobile` passou a espelhar o computador e só
muda a arrumação: "TODO ANO", "?" de ajuda, a barra de ferramentas visível,
o gráfico com o valor em cima da coluna (rola para o lado), o cartão da
Grade e, ao tocar nele, o conteúdo do `PlanModalMeses` de um mês — grupos em
rótulo, categorias em linha (variante como "Nome · Variante"), o nome abre o
ajuste, e o pé Receitas/Despesas/Resultado. Saíram os cartões de grupo com
barra, a família mãe/variantes que só existia no celular e as ferramentas
recolhidas. Não acrescentar no celular o que o computador não tem.

**Conta compartilhada** (10/10/2026, pedido do Guilherme: "duas ou mais
pessoas acessarem a mesma conta"). Cada pessoa tem o próprio login; as
finanças continuam gravadas com o `user_id` do DONO, e quem aceita o convite
lê e grava essas linhas. Migração `015_compartilhamento.sql` (só cria; as
políticas novas SOMAM às antigas). Sem ela o app segue igual e o Perfil diz
que falta ativar.

- **No contexto**: `userIdRef` é o dono das finanças (o `user_id` das
  consultas); `authIdRef` é quem fez login. `resolverDono` decide na entrada
  (último dono lembrado no aparelho quando não há rede). Nome (`perfil`) é de
  cada pessoa — o do membro vai na linha dele de `user_preferences`; o resto
  das preferências é do dono. Aurix, Norte e simulações salvas seguem por
  pessoa. Membro não usa "limpar dados".
- **Convite**: Perfil → "Compartilhar finanças" (`CfgCompartilhar`), por
  e-mail. Ao entrar com o e-mail convidado aparece `ConviteCompartilhamento`
  (inclusive por cima do Onboarding). Aceitar é a função `aceitar_convite`,
  que exige e-mail CONFIRMADO; o dono não pode pôr ninguém sem aceite (não há
  UPDATE para ele). Uma conta compartilhada por pessoa.
- **Gravar sem apagar o que o outro lançou**: o mês (extrato e fatura) é
  mesclado em três vias na gravação (`mesclarMes.ts`: base = o que este
  aparelho leu, meu, deles = o banco agora). Lançamento por id: o que eu
  apaguei sai, o que eles incluíram fica; mesmo campo nos dois, vale quem
  grava. O mesclado volta para a tela (`trazerMesclados`). Contas e
  categorias só apagam ids que ESTE aparelho viu no banco
  (`contasNoBancoRef`) — antes apagavam tudo o que não estava na lista local.
  Isso também resolve o conflito entre aparelhos da mesma pessoa.
- **Quem mexe em qual lançamento** (regra do Guilherme, mesmo dia): todos
  veem tudo; o ADMINISTRADOR (o dono) edita e exclui qualquer lançamento; os
  outros, só os próprios. Cada lançamento guarda `autor` (id do login),
  carimbado na gravação (`carimbarAutor`, em
  [`autorDoLancamento.ts`](src/utils/autorDoLancamento.ts)) — nenhuma tela
  precisa saber. Sem autor = de antes do compartilhamento = do dono. Membro
  que altera, apaga ou muda de dia o lançamento de outro: a gravação devolve
  o original (`respeitarAutoria`) e `AvisoPermissao` explica. O banco confere
  de novo pelo gatilho da migração `016_autoria_lancamentos.sql` (rodar
  depois da 015). Conta paga (`fixasConsolidadas`) não é lançamento: membro
  pode marcar. As telas de edição ainda não mostram cadeado: o membro tenta,
  e a mudança volta com o aviso.
- **Cadastro é só do administrador** (escolha do Guilherme, mesmo dia):
  contas, categorias, plano e as preferências da conta (cenário, alertas,
  saldo inicial do dinheiro). No `AppContext`, `setContas`, `setCategorias`,
  `setPlanos` e o saldo do dinheiro do membro não mudam nada e disparam
  `compass-permissao` com `detail: 'cadastro'` (o `AvisoPermissao` explica);
  os `save*` desses dados nem rodam para membro. Preferência como o cenário
  muda só na tela do membro, sem gravar na linha do dono. Configurações e
  Planejamento mostram `AvisoSoAdministrador`. O banco confere pela migração
  `017_cadastro_so_administrador.sql`: as quatro políticas `_compartilhado`
  de cadastro viram só leitura (rodar depois da 016). Consequência aceita:
  o membro não cria categoria no meio de um lançamento nem escolhe os
  atalhos do Lançar (`pinQuick` é da categoria).
- Conta compartilhada relê do banco a cada minuto com a tela visível.
- Plano (`planejamento_data`): só o administrador grava, então não há mais
  duas pessoas editando o plano ao mesmo tempo; dois aparelhos do próprio
  administrador ainda gravam o ano inteiro, e vale o último.
- `prova66a` (11, a mescla), `prova67a` (10, autoria), `prova67-banco.sql`
  (18, RLS e gatilho num Postgres 16 de verdade), `prova68-banco.sql` (17,
  cadastro só leitura para o membro, com controle sem a 017: 11 falham) e
  `prova66b` (26, no navegador com o AppContext de verdade: dois logins,
  mesmo mês, cadastro bloqueado ao membro, nome, sair).

---

**O azul da identidade tem ar NEON e mora numa variável** (24/10/2026,
Guilherme: "deixar o azul com um ar mais futurista, tipo neon"; escolheu a
versão B · Elétrico entre três). Todo gradiente azul da marca é
`var(--cx-azul)` (`#0b1460 → #1b35c8`, definido em `src/index.css`), e o
brilho ciano (`#22d3ee`) vem de `--cx-brilho` (cartões azuis),
`--cx-brilho-topo` (topos de ponta a ponta), `--cx-bolinha` (bolinhas e o
"+") e `--cx-neon` (borda da barra lateral). O extremo claro `#1b35c8` tem o
brilho de `#1e40af`: branco 8,8:1, rótulo a 75% passa como antes. Azul novo
usa a variável, nunca o hex. As notas que citam `#0f2878 → #1e40af` são
histórico. Variantes mostradas: A (mesmo azul + halo) e C (quase preto).
**O fundo ficou mais calmo** (28/10/2026, Guilherme: "no mobile o azul está
muito intenso"; escolheu a A · Marinho suave, nos dois): `--cx-azul` é
`#101d4f → #26408f` (branco 9,5:1, rótulo a 75% 6,1:1) e a barra do
sistema (`theme-color`) `#101d4f`. O brilho ciano não mudou. Mostrados e
preteridos: Azul profundo, Ardósia e Índigo (`analises/azul-celular/`).
**O azul virou o degradê "noite" da página do Educador, sem neon**
(19/11/2026, Guilherme, depois de ver `/educador`): `--cx-azul` é vertical,
`#070c18 → #111c3f (40%) → #1e40af` (o extremo claro é o próprio limite da
regra do contraste). O brilho ciano saiu de tudo (`--cx-brilho*`,
`--cx-bolinha`, quadro neon, anéis, barra de baixo): **neon só na logo**.
A borda dos cartões é azul-escura FINA (`--cx-borda` `#0b2545`, 1px; a que
avisa, como vermelho, grupo aberto e hoje, segue 2px). Os botões redondos
(`Pilula`: Confere, Pagar…) e as caixas de aviso (letra e botão,
`COR.avisoTexto`) usam o mesmo `#0b2545`; o fundo amarelo do aviso ficou e
o marrom saiu ("nunca gostei do marrom"). Mostrados e recusados no mesmo
dia: âmbar no brilho e nas letras do menu, ícone em quadrado escuro com
desenho âmbar, letra Barlow, avisos no tom do selo "Em breve". Prints em
`analises/cores-educador/`. As notas que citam brilho ciano são histórico.
**A letra do texto é a Barlow 6% maior** (19/11/2026, Guilherme: "parece
que está menor, precisa revisar em todo o app"). `FONTE_SITE` usa a face
`'Barlow App'` (`src/index.css`, `size-adjust: 106%`): o "x" da Barlow mede
515/1000 e o da Inter de antes 546. Os números seguem mais estreitos que
antes, então o que cabia continua cabendo. Os títulos em Barlow Condensed
não mudaram. No "Confira seus saldos" o saldo do banco foi a 15px (`M.corpo`).
**A letra do app é a Atkinson Hyperlegible** (02/12/2026, Guilherme: "sem
óculos fica difícil identificar alguns números"; escolheu a opção 2 entre
Inter, Atkinson, Roboto e Barlow mais grossa, prévias em
`analises/fonte-legivel/`). Uma letra só, a face `'Compass Texto'` em
`src/index.css`, para textos, títulos e números grandes, com algarismos de
mesma largura; `FONTE_SITE` e `FONTE_TITULO` apontam para ela. A Barlow e a
Barlow Condensed saíram do app e ficam só nas páginas públicas (apresentação,
Educador). Ela é ~32% mais larga que a Condensed: número grande encolhe pela
largura com `numeroQueCabe` (`mobile/estilo.ts`, caixa com `containerType:
'inline-size'`), e os títulos do celular foram a 28px. As notas abaixo sobre
Barlow e "Barlow App" são histórico.
**A Início ganhou o ESTILO DA PÁGINA DO EDUCADOR** (19/11/2026, Guilherme:
"o site parece mais bonito que o app"; prévias em
`analises/cores-educador/estilo-site/`, o Simulador aprovado primeiro como
modelo). Revê, só na Início, a recusa do âmbar, da Barlow e do ícone em
quadrado escuro acima: sozinhos não convenceram; juntos com espaço e cartões
brancos, sim. Letra Barlow (`FONTE_SITE`), títulos e números grandes em
Barlow Condensed (`FONTE_TITULO`); o topo escuro tem o rótulo âmbar
(`RotuloTopo`, `#f5b942` 10,5 no escuro) e as DUAS ondas do site no pé
(`OndasTopo`) no lugar dos cantos redondos; cada cartão tem o cabeçalho
`CabecalhoCartao` (ícone âmbar em quadrado `#070c18`, rótulo `#9a5b00` 5,6 e
título em tinta `#0b2545`). "Resumo do mês" e "Plano do mês" deixaram o azul:
cartão BRANCO com borda de 2px em tinta, anéis claros (`Anel claro`), verde
`#15803d` / vermelho `#b91c1c`. Ordem combinada: Início, depois Lançamentos,
por último o Simulador. Peças em `components/mobile/ui.tsx` e `estilo.ts`.
**Lançamentos (Banco, Cartão e Dinheiro) também** (19/11/2026, prévia
aprovada pelo Guilherme): topo escuro com `RotuloTopo` e as duas ondas,
título em Barlow Condensed, cards do topo em vidro (`KpiCard vidro`),
pílulas de conta brancas/translúcidas, data do dia em Barlow Condensed. No
celular o rótulo do topo é a aba (Banco/Cartão/Dinheiro com ícone): "Todo
dia" não existe mais. Nenhum número mudou.
**Radar e Planejamento também** (mesmo dia, aprovado por ele): `PageHeader site`
(topo escuro de ponta a ponta, `RotuloTopo`, título em Barlow Condensed,
ondas); rótulos "Acompanhamento do mês" (não "previsto") e "O seu plano do
ano". No celular, o mesmo no `AcMobileView` e no `PlanMobile`.
**Investimentos, Configurações, Mensagens, Indicar amigos e a folha "Mais"
também** (19/11/2026, aprovado por ele). Configurações tem UM topo escuro
para todas as abas (`topoDaAba` em `Configuracoes.tsx`, com "‹ Configurações"
pelo `voltar` do `PageHeader site` e o botão "+ Nova…" dentro dele); os
cadastros (`Cfg*`) não têm mais cabeçalho próprio. A tela de ícones e a folha
"Mais" usam cartões brancos / linhas com o ícone âmbar no quadrado escuro.
**O Primeiro acesso também** (20/11/2026, aprovado por ele): topo escuro com
"Pergunta X de 6" em `RotuloTopo`, progresso âmbar, título em Barlow Condensed
e ondas; listas e cartões brancos com borda em tinta, ícone âmbar no quadrado
escuro quando marcado, botão Continuar em tinta. Nenhuma pergunta mudou.

**A logo é UMA só: o "Fechado neon"** (27/10/2026, Guilherme: "parece que
estamos usando logos diferentes"; escolheu entre opções nos cards). Eram três
desenhos: a rosa de 4 pontas (login, cadastro, nova senha, termos,
desbloqueio), só a agulha (menu, topo, apresentação) e o ícone antigo em
`#1a56db` (favicon, app instalado, e-mails). Hoje é um anel branco FECHADO
com uma linha ciano por fora e outra por dentro, e a agulha da bússola em pé
(norte branco, sul ciano, luz e sombra): `LogoCompass` em
[`LogoCompass.tsx`](src/components/LogoCompass.tsx), e `SeloCompass` (o
quadrado azul) fora do azul. O nome acompanha (pedido dele): `NomeCompass`,
"Compass" branco com o halo ciano e "One" em `#a5f3fc`, herdando o tamanho
da letra. `public/icone.svg` e os PNGs são o mesmo desenho (links `?v=3`); os
e-mails leem o `icone-192.png` publicado. Passaram e saíram no mesmo dia: o
"Cristal" (C facetado aberto, ficou publicado algumas horas), a agulha
inclinada atravessando o C ("parece um e"), o nome em tubo neon e em caixa
alta. Tela nova usa `LogoCompass` + `NomeCompass`, nunca SVG ou texto próprio.
**A logo virou a ROSA DOS VENTOS dourada** (19/11/2026, Guilherme: "vamos
valorizar a logo"; escolheu "1B com círculo" entre seis conceitos e as
variações com o dourado do site, em `analises/cores-educador/estilo-site/login/`):
estrela de quatro pontas, norte dourado (`#fde68a`/`#e0a020`), pontas brancas,
diagonais e anel fino em `#f5b942`, brilho dourado. `NomeCompass`: halo
dourado e "One" em `#fcd34d`. Ícones regerados (`?v=4`). No mesmo dia
(Guilherme: "ficou bonita mas não se destaca" na tela do celular), o ÍCONE do
app ganhou a rosa ocupando quase o quadrado e borda dourada (opção A; `?v=5`). O parágrafo acima
sobre o "Fechado neon" é histórico; os componentes e a regra continuam.

**Anéis, quadro neon e azul nos cards** (24/10/2026, escolhas do Guilherme
nos cards, mesmo dia do neon). Em card AZUL, todo gráfico tem trilho branco
e preenchimento azul neon (`--cx-trilho`, `--cx-barra`, `#2563eb → #0891b2`,
5,2 e 3,7 no branco): a barra no azul não diz mais o status. Cards de topo
(Radar, Planejamento) no modelo da caixa do saldo final previsto da Início
(`rgba(255,255,255,.12)` com borda a 16%). "Resumo do mês" e "Plano do mês"
da Início: ANÉIS (receitas/despesas em % do plano; grupos que passaram e
abaixo, "1 de 4") e o fecho num QUADRO NEON (borda `#22d3ee` com brilho): a
meta com velocímetro, e a frase do total. Radar: os 4 cards do topo têm anel
em Receitas e Despesas e o Saldo atual no quadro neon; cada GRUPO fechado é
um card branco com anel azul neon e número em `#1d4ed8` (6,7), borda
`#93c5fd`; despesa acima de 100% ganha o marcador amarelo "!" no anel e
borda `#a16207`. Categorias, abertas, seguem verde e amarelo-escuro
(`#15803d` / `#a16207`, `RADAR_TEXTO_CLARO`). As notas acima sobre barras
verde/laranja no Radar e no Resumo do mês são histórico.
No mesmo dia (pedidos dele): no Radar o grupo que PASSOU tem borda e número
em vermelho `#b91c1c` (6,47), com o "!" amarelo; no Planejamento o cartão do
mês segue o grupo do Radar (`ConteudoCartaoMes`, computador e celular):
anel = quanto da meta de economia o mês guarda (✓ cheio ao chegar nela;
vazio sem meta), números `#1d4ed8`, borda `#93c5fd`, e "!" com borda
vermelha quando fica abaixo da meta ou termina negativo. Na Início do
computador, "Resumo do mês" e "Plano do mês" ficam LADO A LADO, com a
mesma altura, e os anéis do Resumo vêm logo abaixo do título (alinhados com
os do Plano), o saldo final previsto/realizado embaixo deles. No topo do Radar
(mesmo dia, depois de passar por 2 × 2 e pelo saldo em quadro neon): UMA
linha, com Saldo inicial, Receitas e Despesas em cards à esquerda e, ao
lado, "Hoje no banco e no dinheiro" fora de card, em 40px; a frase "Ainda dá
para gastar" saiu do topo. As letras encolhem pela largura (`cqi`) e cabem
−R$ 999.999,99 (regra dele: todo número pode chegar a isso; testar com o
valor forçado). O anel do grupo que passou também é vermelho.

---

## Paleta

`cores.ts` nomeia **86%** das cores usadas no app. Antes de escrever um hex
literal, procurar o token — em especial os de estado (`infoFundo`/`infoTexto`,
`sucessoFundo`/`sucessoTexto`, `avisoFundo`, `erroFundo`), que já vêm com o par
fundo + texto medido.

Dois nomes existem justamente para evitar erro:

- `sucessoTexto` (`#15803d`), **não** `COR.verde` — o verde padrão dá 3,2:1
  sobre `sucessoFundo` e reprova.
- `barraVerde` / `barraVermelha` / `barraAmarela` — elemento gráfico vale 3:1.
  As três reprovam como texto; o nome deixa isso explícito.

As cores literais que ainda existem **não foram migradas de propósito**: são
1.184 substituições mecânicas num app visual, sem ganho para o usuário. Migrar
uma tela é bem-vindo quando ela for mexida por outro motivo; migração em massa,
não. Decidido em 30/08/2026.

**A `LandingPage` fica fora da paleta.** É design de marketing, com identidade
própria e 112 cores só dela. Não migrar, agora nem depois.

---

## Dinheiro

**Um único parser**, em [`src/utils/moeda.ts`](src/utils/moeda.ts):

- `parseValor(s)` → `number | null`. Campo vazio vale `0`; só texto inválido vale `null`.
- `parseBRL(s)` → `number`. Tolerante, para leitura de valor já salvo.

- `parseConta(s)` → `number | null`. Soma e subtração de valores ("800+300",
  "1.234,56 + R$ 100"), cada parcela por `parseValor`; arredonda ao centavo.
  Sem operador é `parseValor` puro. Usado na célula do plano
  (`PlanCelulaEditavel`), que mostra "= R$ X" enquanto se digita — pedido do
  Guilherme em 06/10/2026, para parar de somar por fora. `prova44`.

Nunca escrever `parseFloat(...) || 0` de novo. Havia 16 cópias disso, com três
comportamentos diferentes, e cada uma errava de um jeito: `1234.56` virava
`123456`, `12o0` virava `12`, `R$ 1.234,56` virava `0` e apagava a célula.

Onde o usuário digita e confirma, valor inválido **avisa e não grava**. Onde o
`onChange` roda a cada tecla, usar `parseBRL` — `null` no meio da digitação
travaria o campo na vírgula.

Exceção: `<input type="number">` entrega formato en-US e continua com
`parseFloat`. Aplicar `parseValor` ali leria `1.234` como milhar.

**Todo campo numérico abre o teclado de números no celular** (20/10/2026,
pedido do Guilherme): valor em dinheiro e percentual com
`inputMode="decimal"` (números e vírgula), dia e quantidade com
`inputMode="numeric"`. Campo novo de número já nasce com um dos dois.
Consequência aceita: no teclado decimal não há "+", então a conta
"800+300" da célula do plano fica para o computador; no celular o
caminho é "detalhar em itens".

**No Lançar do celular a vírgula é automática** (27/10/2026, pedido do
Guilherme): os dígitos entram pelos centavos, "7399" vira "73,99"
(`mascaraCentavos` em `moeda.ts`, `prova100`). Só lá, por enquanto: os
outros campos aceitam conta ("800+300") ou vírgula digitada, e a máscara
quebraria isso.
O saldo do banco ganhou a mesma vírgula automática (mesmo dia, pedido
dele), na caixa de Lançamentos e no "Está diferente" da Início. O banco
aceita negativo e o teclado numérico não tem "−", então ao lado do campo há
"+/−" (`trocarSinal`); a carteira não fica negativa e não tem o botão.
No celular, o Valor de Lançamentos (Banco e Dinheiro) e da fatura também
(06/11/2026, Guilherme: "não está editando os centavos"); ao editar um
lançamento, o valor gravado vira "12.051,00" no foco (`paraMascara`), para
apagar um dígito não ler reais como centavos. O computador segue aceitando
conta e vírgula digitada. `prova116`.

Cálculos ficam em `number`, não em centavos inteiros: a deriva medida na cascata
de 12 meses com 53 categorias é de R$ 1e-10, ~43 milhões de vezes abaixo do
centavo. Para perguntar se um valor é zero, usar `ehZero()` — comparar com `=== 0`
falha por resíduo de ponto flutuante. Se o app passar a **dividir** dinheiro
(rateio, parcela calculada a partir do total, câmbio), reavaliar.

---

## Categorias e variantes

Uma categoria é identificada pelo par **(nome, variante)** — `descricao` no
código. `Seguro·Civic` e `Seguro·March` são categorias distintas.

Chavear por `nome` puro soma as duas. Usar `catKey(nome, descricao)` de
[`evolucaoCalcs.ts`](src/components/acompanhamento/evolucaoCalcs.ts).

**Categoria MÃE: as variantes variáveis somam nela.** Pedido do Guilherme em
09/10/2026: "posso fazer um planejamento por categoria jogando um valor total
que soma as variantes [...] o valor da variante será da categoria, mas posso
verificar o detalhamento". Regras em [`categoriaMae.ts`](src/utils/categoriaMae.ts).

- **Mãe** é a categoria cadastrada SEM variante e ativa ("Academia"). A regra é
  de cadastro, não de mês — senão a mesma compra mudaria de linha conforme o
  que mais foi gasto.
- Variante **variável** de uma mãe (inclusive desativada ou que nem existe
  mais) soma nela: o gasto vai para a chave da mãe e cada lançamento guarda a
  `variante`; o plano da variante, se houver, entra no da mãe, com o detalhe
  em itens ("Academia 100 · Martin 103").
- Variante **fixa** fica fora: tem valor, dia e conta próprios, e é o valor
  dela no plano que gera o lançamento previsto e a conta a vencer. Somada na
  mãe, ela ficaria sem valor individual — foi o ponto do Guilherme.
- **Sem mãe, nada muda**: Financiamento · Casa e · Civic seguem independentes.

Onde a regra vive, e por que só ali: a montagem do realizado
(`construirRealizadoMes`, `chaveDe`), a leitura do plano (`resolverPlanCats`
e `valorFixaNoMes` passam por `juntarNaMae`), o laço da variável em
`faltaVariavelDoMes` (filha não é parcela própria) e o gravador
(`mudarLinhaDoPlano` junta antes de gravar, e gravar numa filha grava na mãe).
Radar, previsão, Início, alertas e revisão leem desses quatro. O Planejamento
não lista as filhas variáveis (`dadosBaseDoPlano`) e lê a mãe somada. O Radar,
aberto numa mãe, mostra "Por variante" e a etiqueta em cada lançamento.

Junto, uma correção em `resolverRealKey`: linha sem variante não "pega" a
chave única de uma variante quando a categoria sem variante existe. Com a fixa
"Academia · Plano anual" paga sozinha no mês, a Academia mostrava os mesmos 80
e o grupo somava 160.

`prova57` (35 invariantes): plano antigo (com valor na linha da variante) e
plano juntado na mãe dão o MESMO saldo previsto nos três cenários. A `prova28`
segue com 534 contra a versão anterior.

Ainda não acompanham a regra (só a lista de escolha; os números ficam certos,
porque o valor soma na mãe ao ser lido): o assistente de planejamento e o
"Incluir no planejamento" do Simulador ainda oferecem as filhas; o Radar do
celular não tem a faixa "Por variante"; a Revisão Mensal lista a linha da filha
com zero até o plano ser regravado.

**Renomear a categoria leva junto o que já está gravado.** Pedido do
Guilherme em 12/10/2026: trocar nome ou variante de uma categoria com
lançamento não deve pedir para arrumar os lançamentos. O lançamento guarda a
categoria pelo TEXTO, então trocar só o cadastro jogava o gasto em "Outras" e
deixava a linha do plano com nome que não existe. Hoje, ao salvar (só o
administrador), [`renomearCategoria.ts`](src/utils/renomearCategoria.ts) troca
`categoria`/`subCategoria` no extrato, no dinheiro e na fatura (e a descrição
que era só o nome da categoria), a linha do plano em todos os anos (id, par ou
posição do plano antigo) com os itens de parcela, e o rótulo dos motivos
anotados do login. Só texto, nenhum valor. Renomear para um par que já existe
é recusado, porque juntaria duas categorias sem volta. Renomear a mãe não leva
as variantes com cadastro próprio. `prova72` (18 invariantes).

**"Nova receita" só oferece grupo de receita** (15/12/2026, relatado pelo
Guilherme: a receita "Férias" vinha em "Outros", com a lista de despesa).
`gruposDisponiveis(categorias, tipo)`: grupo é do tipo quando tem categoria
ativa daquele tipo; sem nenhuma, é de despesa, menos "Renda". Receita não
reconhecida nasce em "Renda" (`grupoNeutro`). `prova143` (12).

**A fatura do cartão nunca vira categoria** (18/10/2026, Guilherme: "a
categoria de cartão de crédito não pode existir"). Nome que É a fatura
("Cartão de crédito", "Fatura Nubank", o nome do próprio cartão) é recusado
por `ehFaturaDoCartao` em [`novaCategoria.ts`](src/utils/novaCategoria.ts):
no "+ Nova" (`montarCategoria`), em Configurações (nome novo) e no primeiro
acesso, onde "Outra conta" / "Outro gasto" com esse nome avisa e não grava.
A fatura entra pelo cartão e as compras dela já estão nas categorias; uma
categoria assim contaria a compra duas vezes. "Anuidade do cartão" passa.
Quem já tem uma exclui em Configurações. `prova83` (13).
O aviso diz que cartão é FORMA DE PAGAMENTO e se cadastra em Configurações ›
Cartões (20/10/2026, pedido dele), e em Configurações aparece já ao
digitar o nome, antes de salvar.

**O nome no cadastro tem autocomplete, e é gravado com a grafia da
existente.** Pedido do Guilherme em 08/10/2026: o campo era aberto. Ao digitar,
as categorias do tipo com uma palavra que começa com o digitado (sem acento e
sem caixa), as do grupo escolhido primeiro; escolher uma usa o nome EXATO e
avisa que será uma nova variante. Nome que não casa diz "✦ Nova categoria". Ao
salvar, "academia" vira "Academia" (`nomeCanonico`): o casamento por nome é
exato, e a grafia diferente virava outra categoria no plano e no Radar. Regras
em [`nomeCategoria.ts`](src/utils/nomeCategoria.ts), campo em
`NomeCategoriaCampo`. `prova56` (16 invariantes).

Ao casar uma categoria com a linha do plano: tentar o par exato primeiro; só cair
para o nome puro quando existir **uma única** linha com aquele nome (plano antigo,
de antes das variantes). Com duas, não há fallback — escolher uma somaria no
lugar errado. Use `acharPlanCat` de `evolucaoCalcs.ts`, não escreva de novo.

**Casar sempre contra o plano RESOLVIDO, nunca contra o cru.** Plano antigo guarda
a linha só com o nome; é o `resolverPlanCats` que atribui a variante por posição —
por isso a tela mostra `Financiamento · Casa` mesmo com `descricao` nula no banco.
Quem procura no plano cru encontra duas linhas chamadas "Financiamento", se recusa
a escolher (corretamente) e o valor some.

O sintoma é traiçoeiro: **o previsto aparece e o realizado não**, porque os dois
vêm de caminhos diferentes. E só quebra a variante cuja linha está nua — a irmã,
que tem `descricao` gravada, continua funcionando, o que faz o erro parecer
aleatório. Aconteceu em 31/08/2026 no Radar.

---

## Supabase

**Tabela nova no `public` leva GRANT na mesma migração** (a partir de
30/10/2026 o Supabase deixa de dar acesso automático da Data API a tabelas
novas; as existentes, até a 020, não mudam). Sem o grant, o supabase-js
recebe "permission denied". Padrão, logo depois do `create table` e antes
do RLS:

```sql
grant select, insert, update, delete on public.nova_tabela to authenticated;
grant select, insert, update, delete on public.nova_tabela to service_role;
```

**`anon` não recebe grant**: o app só lê e grava logado, e o que precisa
passar sem login vai por função `security definer`. Grant continua não
substituindo RLS: toda tabela nova segue com `enable row level security` e
políticas. Vale também para `supabase db reset` e projeto novo, que recriam
o schema pelas migrações.

**A sessão cai depois de 30 minutos sem uso**, com aviso no último minuto
("Você ainda está aí?" · Continuar conectado / Sair agora). Decidido pelo
Guilherme em 26/09/2026: o Supabase renova a sessão sozinho, sem prazo, e quem
abrisse o navegador no mesmo computador dias depois entrava direto. Regra e
motivo em [`utils/inatividade.ts`](src/utils/inatividade.ts); o aviso é o
`AvisoInatividade`, montado no `AppShell`. Cobre o computador deixado aberto;
não protege contra sessão roubada — o limite no próprio Supabase faria isso, e
parece ser recurso de plano pago.

A última atividade mora no **localStorage**, para valer entre abas (usar uma
mantém as outras) e ao reabrir o navegador depois do prazo (abre deslogado).
O carimbo é apagado **sempre que não há sessão**, no `onAuthStateChange` —
senão um login novo herdaria o carimbo velho e sairia na hora.

A saída é o mesmo `sairDaConta` do menu, que **salva tudo antes** de
desconectar. O componente chama sempre a versão mais recente dele por uma
ref: uma versão presa no efeito de montagem salvaria dados velhos por cima
dos novos. A tela de login diz por que a pessoa saiu. A `prova29` tranca os
limites: 29:00 avisa com 60 s, 29:59 com 1 s, 30:00 sai.

**Entrar com digital é passkey nativo do Supabase** (11/10/2026, pedido do
Guilherme). `auth.experimental.passkey` ligado em `lib/supabase.ts`; regras
em [`utils/digital.ts`](src/utils/digital.ts). Sem tabela nem função nossa:
o Supabase guarda a chave pública e abre a sessão. Depende de Passkeys ligado
no painel (Authentication), com o domínio do app como Relying Party; sem
isso o botão aparece e diz que falta ativar. E-mail e senha seguem valendo.
O botão só aparece onde o aparelho tem leitor; fica em destaque no topo
depois que alguém já entrou com digital naquele aparelho (localStorage). Após
entrar com a senha, oferece cadastrar UMA vez por login e aparelho; "Agora
não" não volta. Cadastro e remoção também no Perfil (`CfgDigital`).
Com a digital já usada no aparelho, **a leitura abre sozinha** ao chegar no
login (pedido dele no mesmo dia), uma vez por abertura e sem mostrar erro;
não abre logo depois de "Sair" (`marcarSaida` no `sairDaConta`), mas abre
depois da saída por inatividade. Onde o navegador exige um toque (Safari no
iPhone), falha calada e fica o botão. A saída
por inatividade continua: depois dela entra-se de novo com a digital.

**No celular com a digital, a sessão não cai: a tela TRAVA** (24/10/2026,
pedido do Guilherme: "no mobile, temos que pensar em um mecanismo de acesso
mais rápido"). Com a digital cadastrada naquele aparelho
(`digitalCadastradaAqui`), os 30 minutos sem uso, ou reabrir depois deles,
mostram `TelaBloqueio` (azul, "Olá, X", "Desbloquear") em vez de sair; a
digital destrava pelo mesmo `signInWithPasskey` do login, e a Início já está
carregada por baixo. "Entrar com senha ou outra conta" sai. Sem digital, ou
no computador, a saída de 30 minutos continua igual. Quem já entrou no
aparelho (`compass-ja-entrou-aqui`) ou abre pelo ícone instalado vai da "/"
direto ao login, sem a página de apresentação; quem chega pela primeira vez
(link de indicação) ainda a vê. A Bússola convida a pôr o app na tela inicial
(`ConviteInstalar`: botão no Android, caminho no iPhone, "Agora não").
Regras em [`acessoRapido.ts`](src/utils/acessoRapido.ts).

**A primeira tela sem login são duas escolhas** (28/12/2026, relatado pelo
Guilherme: a tia dele recebeu o link, caiu no login e não soube o que fazer).
Aparelho em que ninguém entrou ainda abre `/comecar`: "Criar conta grátis" ou
"Já tenho conta"; quem já entrou vai ao login (`telaDeEntrada` em
`acessoRapido.ts`). O cadastro perdeu o "Confirmar senha" (o olho mostra a
senha) e as frases de voo; e-mail que já tem conta agora avisa (o Supabase não
dá erro: devolve usuário sem `identities`). No login, "Criar conta grátis" é
botão. Quem usa a digital vê só ela e **"Entrar com senha ou outra conta"**: o
mesmo botão da tela travada, que abre o e-mail e senha sem pedir a digital de
novo (`pedirOutraConta`) e deixa o aparelho perguntar de qual conta é a chave.
A digital não aparece em aparelho onde nunca foi usada. O Google sempre
pergunta a conta (`select_account`). `/cadastro` logado pede para sair antes.
`prova151` (3).

**Dois endereços, um Worker** (11/11/2026, pedido do Guilherme: "quando o
usuário fizer login, entrar no app.compass-one.com.br"). O www é a
apresentação (mais termos, privacidade e o link de indicação `/i/<código>`);
login, cadastro e o app moram no **app.compass-one.com.br**. O script do
`index.html` manda do www para o app. no mesmo caminho, antes do app carregar:
qualquer outra tela, e o "/" de quem tem sessão salva, já entrou no celular ou
abre pelo ícone. Exceção: lançamento sem internet ainda não gravado (está no
localStorage do www) roda lá uma vez e grava. No app. o "/" sem login é o
login, nunca a apresentação, e o `_headers` manda `noindex`. Links que saem do
aparelho (e-mail, Google, convite) usam `urlDoApp` → app.; os da apresentação,
`hrefDoApp`, que leva o código de indicação no endereço (`?indicacao=`), porque
o localStorage de cada endereço é separado. Consequência aceita: quem usava o
www entra de novo uma vez, e o ícone instalado pelo www deve ser reinstalado.
Regras em [`site.ts`](src/utils/site.ts); `prova120` (18).

**A apresentação do voo é a página oficial** (24/11/2026, Guilherme: "coloque
o v2 como site oficial"). `LandingPageV2` é a "/" do www e é ela que o
`prerender.tsx` escreve no `dist/index.html`. A antiga (`LandingPage`) fica
arquivada em `/v1`, no ar e com `noindex`; `/v2` leva à "/". Não apagar a v1.

O `.env` local aponta para o **mesmo projeto** da Vercel: **rodar em localhost
grava em produção**. Há mais de um usuário real na base.

**Backup do banco é semanal, pelo GitHub** (25/10/2026, escolha do
Guilherme; o plano gratuito do Supabase não guarda cópia):
`.github/workflows/backup-banco.yml`, domingo 3h, `pg_dump` do `public` e
dos logins, trancado com `BACKUP_SENHA`, artefato de 90 dias. Configurar e
restaurar em [`docs/backup-do-banco.md`](docs/backup-do-banco.md).

**Toda leitura que pode passar de mil linhas usa `lerTudo`** (25/10/2026,
pacote 2): o Supabase corta em 1.000 linhas SEM erro, e o saldo depende do
histórico inteiro. Extrato e fatura são lidos em páginas, com ordem pela
chave inteira ([`lerTudo.ts`](src/utils/lerTudo.ts), `prova96`). Carregar só
os últimos meses foi descartado: o mês abre com o fechamento do anterior.

**E-mail de convite tem limite** (mesmo dia, migração 021): 5 por dono em 24
horas e o mesmo convite a cada 10 minutos, contados pela função
`convite-email` em `envios_convite` (só service_role). Sem a tabela, a
função não envia; o convite continua valendo.

**"Baixar meus dados"** no Perfil (LGPD): um JSON com todas as tabelas do
login ([`baixarMeusDados.ts`](src/utils/baixarMeusDados.ts)). Tabela nova
com dado da pessoa entra em `TABELAS_EXPORTADAS`.

Nunca executar SQL destrutivo direto. Apresentar o SQL para revisão antes de
qualquer `alter`, `drop` ou `delete`.

Segredos (chaves de API) vivem em `supabase secrets`, nunca em `VITE_*` — variável
`VITE_` vai embutida no bundle e fica legível em texto puro no `.js` publicado.

---

## Console

`console.error` e `console.warn` em caminhos de falha ficam — são o que grita
quando algo dá errado em produção.

`console.log` de diagnóstico vai atrás de `import.meta.env.DEV`: existe no
localhost e some do bundle publicado. Debug de investigação não fica para trás.

---

## Provas e publicação

**As provas moram em [`provas/`](provas/), no repositório** (25/10/2026,
revisão técnica). Antes ficavam na pasta temporária de cada sessão e se
perdiam: das ~95 citadas acima, só a 74, 75, 76, 77 e 95 sobreviveram. Prova
nova é salva lá, com `console.log('provaNN: X ok, Y falhas')` no fim, e as
imports relativas (`../src/utils/...`). `npm run provas` roda todas;
`npm run verificar` faz tipos, lint, provas e build.

A Vercel roda as provas ANTES do build (`buildCommand` no `vercel.json`):
prova vermelha não publica, e o site fica na versão anterior. O GitHub roda
`npm run verificar` a cada push (`.github/workflows/verificacao.yml`). Regra
que muda de propósito muda a prova junto, com um comentário de quando e por
quê (ex.: a 75 e a 76 em 25/10).

**A hospedagem está indo para a Cloudflare** (29/10/2026, pedido do
Guilherme: o gratuito da Vercel proíbe uso comercial e tem limite diário).
Passo a passo em [`docs/hospedagem-cloudflare.md`](docs/hospedagem-cloudflare.md).
Enquanto as duas existirem, `public/_headers` e o `vercel.json` têm os mesmos
cabeçalhos: mudar um é mudar o outro. Lá é um Worker só de arquivos
estáticos (`wrangler.jsonc`, sem código de servidor), o build é o mesmo
(`npm run provas && npm run build`) e só o `main` publica.

**Build da Cloudflare que falha sozinho** (15/12/2026: o 083a335 deu
"Workers Builds: failure" e o mesmo build passou limpo aqui). Conferir com
`gh api repos/gmuller1977/compass-one/commits/<sha>/check-runs`; daqui não
se vê o registro nem se pede "Retry build". Se o build local passa, um novo
envio ao main com uma mudança real publica de novo.

**Ramos `claude/*` não geram deploy na Vercel** (`git.deploymentEnabled` no
`vercel.json`): o plano gratuito tem limite diário, e só o `main` publica.

**Monitor de erros: Sentry** (02/11/2026, escolha do Guilherme). Erro de
tela (`ErroDeTela`) e erro não tratado vão para o Sentry, que avisa por
e-mail. Liga só no build publicado e com `VITE_SENTRY_DSN` (o DSN é público;
variável de build na hospedagem). Vai só o erro, a tela sem o que vem depois
do "?" e o navegador: sem usuário, sem migalhas de console, rede ou clique
(`monitorDeErros.ts`). `src/ligarMonitor.ts` é o PRIMEIRO import do
`main.tsx`, para pegar também erro na carga do app. Está na política de
privacidade.

**Erro de tela não deixa a página em branco**: `ErroDeTela` (em `App.tsx`,
por dentro do `AppProvider`, que segue gravando) mostra "Algo deu errado
nesta tela" com Recarregar e Ir para o início.

O `vercel.json` manda os cabeçalhos de proteção (sem abrir dentro de outro
site, `nosniff`, `Referrer-Policy`, `Permissions-Policy` com microfone só no
próprio app, para a voz). Os ícones Tabler vêm do pacote npm, não de CDN.
