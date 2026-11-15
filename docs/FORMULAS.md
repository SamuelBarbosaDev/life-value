# Fórmulas e regras de negócio

Todas as fórmulas vivem em [`core/`](../core), em funções puras (sem Vue, sem DOM), cobertas por testes em [`tests/`](../tests).
Os valores de tempo são **estimativas**: cada tela mostra as premissas usadas.

## 1. Constantes de calendário — `core/constants.ts`

| Constante | Valor | Por quê |
|---|---|---|
| Dias por ano | 365,2425 | Ano gregoriano médio (inclui bissextos) |
| Semanas por ano | 365,2425 ÷ 7 ≈ **52,1775** | |
| Semanas por mês | 52,1775 ÷ 12 ≈ **4,348** | **Nunca 4**. Usar 4 subestima as horas mensais em ~8% |
| Dias por mês | ≈ 30,44 | |
| Horas por ano | ≈ 8.765,82 | |

Regra geral: métricas mensais são sempre **anual ÷ 12**. Assim os meses de 4 e de 5 semanas se compensam.

## 2. Valor da hora — `core/income.ts`

### Jornada

```
horas/dia     = (término − início − intervalos) ÷ 60      (término < início ⇒ +24 h, jornada noturna)
              ou "horas efetivamente trabalhadas", se informadas
dias/ano      = dias_por_semana × 52,1775 − férias − feriados   (férias e feriados em dias de trabalho)
horas/ano     = dias/ano × horas/dia
```

Para renda **por projeto**: `horas/ano = horas_por_projeto × projetos_por_mês × 12` (o horário é ignorado).

### Rendimento bruto anual

| Período | Bruto anual |
|---|---|
| Mês | valor × pagamentos por ano (12; CLT ≈ 13,33 = 12 + 13º + 1/3 de férias) |
| Semana | valor × 52,1775 |
| Dia | valor × dias trabalhados/ano |
| Hora | valor × horas/ano |
| Projeto | valor × projetos/mês × 12 |

### Faturamento, lucro e líquido

```
despesas/ano  = despesas mensais da atividade × 12
lucro         = bruto − despesas                      (para negócios: faturamento − custos)
base líquida  = bruto × (líquido informado ÷ bruto informado)    se o líquido for conhecido
              = bruto × (1 − % de descontos)                     se o % for conhecido
              = bruto                                            senão (sinalizado como estimativa)
líquido/ano   = base líquida − despesas/ano
```

O % de descontos incide sobre o bruto/faturamento (como INSS + IR efetivos ou a alíquota do Simples/MEI).
Faturamento **nunca** é tratado como renda pessoal sem descontar custos; sem custos informados, o app avisa.

### Resultados

```
hora bruta   = bruto/ano ÷ horas/ano
hora líquida = líquido/ano ÷ horas/ano
por dia      = anual ÷ dias trabalhados/ano
por semana   = anual ÷ 52,1775
por mês      = anual ÷ 12
```

Consequência importante: 13º, 1/3 de férias e férias remuneradas **aumentam** o valor real da hora (mais dinheiro, menos horas).

**Exemplo do enunciado** — R$ 6.600 líquidos/mês, seg–sex, 7h–17h, sem intervalo:
`horas/ano = 5 × 52,1775 × 10 = 2.608,9 h` · `hora = 79.200 ÷ 2.608,9 = R$ 30,36` · celular de R$ 7.000 = **230,6 h**.
(Com 4 semanas/mês seriam 200 h/mês e R$ 33/h, ou seja, um erro de 9%.)

### Consolidado (várias fontes)

```
hora consolidada  = Σ líquido/ano ÷ Σ horas/ano          (média ponderada pelas horas)
dias de trabalho  = |união dos dias da semana| × 52,1775 × fração trabalhada + dias de projetos
horas/dia médias  = Σ horas/ano ÷ dias de trabalho
```

Valores em outras moedas são convertidos para a moeda principal antes de somar.

## 3. Dinheiro → tempo — `core/purchase.ts`

```
horas de trabalho     = valor ÷ hora líquida de referência
jornadas              = horas ÷ horas por dia de trabalho
dias corridos         = valor ÷ (líquido anual ÷ 365,2425)         dias de calendário de renda
% da renda mensal     = valor ÷ (líquido anual ÷ 12) × 100
% da vida restante    = horas de trabalho ÷ horas de vida restantes × 100
% do trabalho restante= horas de trabalho ÷ (horas/ano × anos até aposentar) × 100
```

A referência é uma fonte específica ou o consolidado (configurável por registro).

### Parcelamento (Tabela Price)

```
parcela  = P · i ÷ (1 − (1 + i)^−n)          i = 0 ⇒ P ÷ n
total    = parcela × n
juros    = total − preço à vista
```

Se o usuário informa a parcela, a taxa implícita é obtida por bisseção. O tempo de vida é calculado sobre o **total pago**;
o compromisso mensal (parcela em horas e em % da renda) é mostrado à parte.

### Recorrentes

`custo anual = valor × ocorrências/ano` (semanal 52,18 · mensal 12 · anual 1). Projeções de 10 anos e até a aposentadoria são nominais (sem reajuste).

## 4. Tempo livre — `core/freeTime.ts`

```
valor econômico = horas × valor da hora
    método 1: hora líquida de trabalho
    método 2: valor personalizado da hora livre (se não informado, cai para o método 1)
% do tempo livre semanal = horas ÷ horas livres na semana × 100
jornadas equivalentes    = horas ÷ horas por dia de trabalho
```

O valor é **custo de oportunidade**, não dinheiro gasto, e a interface diz isso.

## 5. Deslocamento — `core/commute.ts`

```
dias/ano          = dias por semana × 52,1775 × fração de dias trabalhados (férias/feriados)
horas/dia         = (ida + volta) ÷ 60
horas/ano         = horas/dia × dias/ano      · semana = ano ÷ 52,1775 · mês = ano ÷ 12
horas na carreira = horas/ano × anos até a aposentadoria
combustível/dia   = km ida+volta ÷ km/l × preço do litro        (ou gasto mensal informado)
custo direto/ano  = (combustível + transporte + estacionamento + pedágio)/dia × dias/ano + fixos mensais × 12
oportunidade/ano  = horas/ano × valor da hora
hora real         = (líquido/ano − custo direto/ano) ÷ (horas de trabalho/ano + horas de deslocamento/ano)
```

**Sem dupla contagem:** custo direto (dinheiro gasto) e custo de oportunidade (valor do tempo) são exibidos em blocos separados e nunca somados.
A "hora real" combina os dois efeitos de forma coerente: tira o dinheiro gasto do numerador e soma o tempo ao denominador.

## 6. Tempo de vida — `core/life.ts`

```
idade            = (hoje − nascimento) ÷ 365,2425      (ou idade informada)
anos restantes   = max(0, expectativa − idade)
meses/semanas/dias/horas restantes = anos × 12 / 52,1775 / 365,2425 / 8.765,82
décadas          = anos ÷ 10
```

### Semana média (168 h)

```
sono         = horas de sono/dia × 7
trabalho     = Σ horas/ano das fontes ÷ 52,1775        (média, já com férias)
deslocamento = horas/semana do cenário marcado como atual
obrigações   = Σ horas semanais cadastradas (refeições, tarefas, cuidados…)
livre        = max(0, 168 − sono − trabalho − deslocamento − obrigações)
```

Tempo fora do trabalho **não** é tratado como livre automaticamente. Se a soma passar de 168 h, o app avisa.

### Projeção da vida restante

Até a idade de aposentadoria vale a semana atual; depois, trabalho e deslocamento viram tempo livre (sono e obrigações continuam).
`total = semana × 52,1775 × anos` em cada fase; a soma das categorias é igual às horas restantes (testado).

### Expectativa de vida sugerida

Expectativa **ao nascer** para homens, por país (IBGE 2023: 73,1 anos no Brasil). É uma hipótese estatística, não uma previsão individual.
Quem já é adulto tem, em média, expectativa condicional um pouco maior. O usuário pode alterar o valor quando quiser.

## 7. Aposentadoria — `core/retirement.ts`

Tudo é calculado em **valores reais (dinheiro de hoje)**, o que evita confundir valores nominais com poder de compra.

```
retorno líquido nominal = r × (1 − imposto sobre rendimentos) − taxas
retorno real anual      = (1 + líquido) ÷ (1 + inflação) − 1            (Fisher)
i (mensal)              = (1 + real)^(1/12) − 1

meta simplificada       = renda mensal × multiplicador      (300× ⇔ retirada de 12/300 = 4% a.a.)
valor futuro            = P₀(1+i)ⁿ + A((1+i)ⁿ − 1)/i
meses até a meta        = ln((M·i + A) ÷ (P₀·i + A)) ÷ ln(1+i)       (i = 0 ⇒ (M − P₀)/A)
aporte necessário       = (M − P₀(1+i)ⁿ) · i ÷ ((1+i)ⁿ − 1)
patrimônio p/ n meses   = R · (1 − (1+i)^−n) ÷ i                     (valor presente das retiradas)
duração do patrimônio   = −ln(1 − P·i/R) ÷ ln(1+i);  se P·i ≥ R ⇒ perpétuo
meta nominal na data    = meta × (1 + inflação mensal)^meses
```

A regra do multiplicador é mostrada como **referência simplificada**. Ao lado dela aparecem o patrimônio necessário para 25, 30, 35, 40 e 50 anos de retiradas,
o necessário para chegar à expectativa de vida e a projeção mês a mês. Imposto sobre rendimentos é aplicado de forma simplificada (anual, sobre o retorno).

## 8. Diário — `core/journal.ts`

```
custo em dinheiro    = valor (ou total do parcelamento), convertido para a moeda principal
trabalho para pagar  = custo ÷ hora líquida da referência do registro
tempo vivido         = duração
tempo de vida total  = trabalho para pagar + tempo vivido
custo de oportunidade= tempo vivido × valor da hora livre
```

Totais por dia, semana ISO-8601, mês e ano. Despesas recorrentes contam na data em que foram registradas.
Compras, serviços e atividades de tempo livre são **o mesmo tipo de registro**: as calculadoras salvam no diário e o painel lê só de lá, então nada é contado duas vezes.

## 9. Moedas — `core/currency.ts`

As cotações são guardadas como "unidades por 1 USD". `converter(x, A→B) = x ÷ porUSD[A] × porUSD[B]`; `1 BTC = 100.000.000 sats`.
A busca automática (opcional) consulta o preço público do BTC em USD/BRL/EUR na CoinGecko e deriva as taxas fiduciárias.
Sem internet, valem as taxas manuais.
