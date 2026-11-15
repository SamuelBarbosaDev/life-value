# Planejamento do produto

Análise feita antes da implementação: o que estava faltando, onde havia inconsistências, quais decisões foram tomadas e por quê.

## 1. Proposta

> Tudo tem um preço em dinheiro, mas também tem um preço em tempo de vida.

O produto gira em torno do **tempo**. O dinheiro é só a unidade de conversão. Por isso a primeira coisa no painel é a calculadora "Quanto custa, em vida?", e não um saldo.

## 2. Inconsistências e lacunas encontradas no enunciado (e como foram tratadas)

| # | Ponto | Problema | Decisão |
|---|---|---|---|
| 1 | Mês de 4 semanas | Subestima as horas mensais em ~8% | Mês = ano ÷ 12; semana = 365,2425 ÷ 7 |
| 2 | Salário mensal × horas | Ignorar 13º, 1/3 de férias, férias e feriados distorce a hora real | Campos "pagamentos por ano", "férias" e "feriados", mais o botão "Aplicar padrão CLT" |
| 3 | Renda por projeto | Não tem jornada fixa | Horas por projeto × projetos/mês |
| 4 | Faturamento × renda | Faturamento não é lucro nem remuneração | Despesas da atividade + % de impostos; aviso quando um negócio não tem custos |
| 5 | Líquido desconhecido | Muitos usuários não sabem o líquido | Três modos: líquido, % de descontos ou "não sei" (vira estimativa sinalizada) |
| 6 | "Dias corridos equivalentes" | Ambíguo | Definido como dias de calendário de renda líquida (valor ÷ renda anual/365,24) |
| 7 | "% da vida restante" | Ambíguo | Horas de trabalho ÷ horas de vida restantes; também % das horas de trabalho até aposentar |
| 8 | Deslocamento | Risco de somar gasto e tempo | Blocos separados; a "hora real" combina os dois de forma coerente |
| 9 | Tempo livre | Não é "tudo que não é trabalho" | Sono, deslocamento e obrigações cadastradas são descontados |
| 10 | Projeção de vida | Após aposentar, trabalho e trajeto deixam de existir | Projeção em duas fases |
| 11 | Expectativa de vida | Ao nascer ≠ condicional à idade atual | Sugestão rotulada como hipótese estatística, editável |
| 12 | Regra dos 300 | Equivale a 4% a.a. e ignora inflação, impostos e sequência de retornos | Mostrada como referência; a projeção usa a taxa real líquida e compara durações de 25 a 50 anos |
| 13 | Inflação | Misturar nominal e real confunde | Tudo em valores de hoje; a meta nominal na data é exibida à parte |
| 14 | Bens, tempo livre e diário | Três cadastros separados contariam a mesma coisa duas vezes | **Modelo único de registro** (`Entry`); as calculadoras salvam no diário |
| 15 | Recorrentes | Pontual × recorrente | Recorrência semanal/mensal/anual com custo anualizado |
| 16 | Parcelado | Total × compromisso mensal | Tabela Price, juros embutidos, parcela em horas e em % da renda |
| 17 | Moedas offline | API externa não pode bloquear o uso | Taxas manuais por padrão; busca opcional |

## 3. Melhorias propostas (mantendo o conceito)

- **Hora real**: quanto sua hora vale depois de descontar deslocamento em tempo e dinheiro.
- **Linha da vida em décadas**: cada ponto é um ano, com as fases vivido, trabalho e aposentadoria.
- **Desejada × obrigação** em cada registro, com quanto do tempo livre do mês ficou comprometido por obrigações.
- **Comparação de fontes de renda** para a mesma compra ("quanto tempo como programador × como marceneiro").
- **Modo exemplo** claramente sinalizado, para explorar sem digitar nada.
- **Lembrete de backup**, já que os dados vivem só no navegador.

## 4. Arquitetura

```
core/          regras de negócio puras (TypeScript, sem Vue): reaproveitáveis em app Android/backend
persistence/   esquema (zod), validação/migração, repositório local (IndexedDB → localStorage → memória)
app/           interface Nuxt: páginas, componentes, composables
  composables/useApp.ts    estado + salvamento automático (debounce) + backup
  composables/useCalc.ts   composição reativa das funções do core (sem regras próprias)
tests/         testes Vitest do core e da persistência
```

**Por que Nuxt em modo SPA (`ssr: false`)**: os dados vivem no navegador, então não há o que renderizar no servidor. `nuxt generate` produz HTML/JS estáticos com `404.html` como fallback de rotas, o que funciona no GitHub Pages. Roteamento por arquivos, auto-imports e TypeScript sem configuração.

**Por que nenhuma biblioteca de componentes**: o pedido era CSS puro e um visual próprio. As bibliotecas Vue maduras trazem o próprio sistema de estilos (ou dependem de Tailwind) e aumentariam o pacote. Os ~12 componentes necessários (campo, número pt-BR, segmentado, modal com `<dialog>`, toasts…) foram escritos à mão.

**Por que gráficos em SVG próprio**: são só cinco formas (barra segmentada, rosca, colunas, linha, grade da vida). ECharts/Chart.js adicionariam de 200 a 1.000 KB para isso. Os componentes próprios têm legenda com rótulos diretos, dica ao passar o mouse, tabela acessível e tema escuro selecionado. A paleta foi validada para daltonismo (ΔE ≥ 8 entre vizinhos).

**Persistência**: um único documento versionado (`schemaVersion`) no IndexedDB via `idb-keyval` (≈ 1 KB). O formato é o mesmo do backup JSON, o que facilita sincronizar com um backend no futuro: basta trocar o `StateRepository` por uma implementação remota.

## 5. Modelos de dados

Veja [`core/types.ts`](../core/types.ts). Resumo:

- `Profile`: nome, data de nascimento/idade, país, moeda, expectativa, unidade de tempo, idade de aposentadoria, método de valoração do tempo livre, fonte de referência.
- `IncomeSource`: tipo, moeda, período, bruto, líquido ou % de descontos, despesas, pagamentos/ano, dias, horário, intervalos, horas efetivas, férias, feriados, campos de projeto.
- `Entry`: registro único do diário (compra, serviço, atividade, obrigação, deslocamento, experiência, recorrente, outro), com valor, duração, pagamento, parcelas, recorrência, desejada/obrigação.
- `CommuteScenario`: tempos, dias, meio de transporte, combustível (por distância ou mensal), transporte público, estacionamento, pedágio, outros.
- `LifeSettings`: sono + obrigações recorrentes.
- `RetirementPlan`: renda desejada, patrimônio, aporte (valor ou %), rentabilidade, inflação, imposto, taxas, multiplicador.
- `CurrencySettings`: cotações por USD, origem, data.
- `AppMeta`: datas, último backup, onboarding, modo exemplo.

## 6. Experiência

- **Mobile-first**: barra inferior com 5 seções (Início, Calcular, Diário, Vida, Ajustes); no desktop vira uma barra lateral com subitens.
- **Onboarding de 3 etapas** (você → horizonte → renda) termina mostrando o valor da sua hora e o custo do celular de R$ 7.000.
- Cálculos **ao vivo** enquanto se digita; números aceitam "7.000,50" e "7000.5".
- Cada resultado tem um bloco "Premissas" ou "Como calculamos".
- Estados vazios com uma ação clara; nenhum gráfico com dados fictícios. Os dados de exemplo ficam marcados com uma faixa permanente.
- Acessibilidade: rótulos ligados aos campos, `aria-live` nos resultados, modal nativo com foco preso, tabelas alternativas aos gráficos, contraste AA, foco visível, `prefers-reduced-motion`, `forced-colors`, link "pular para o conteúdo".
