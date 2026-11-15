# Custo da Vida

**Quanto da sua vida custa cada escolha?**

Um site estático que transforma dinheiro em tempo de vida. Você informa sua renda, sua jornada e sua expectativa de vida, e o Custo da Vida mostra quantas horas de trabalho e quanto do seu tempo custam uma compra, um compromisso de sábado, o trajeto até o trabalho ou a sua aposentadoria.

> Ganhando R$ 6.600 líquidos por mês, de segunda a sexta, das 7h às 17h, um celular de R$ 7.000 custa **cerca de 230 horas da sua vida** trabalhando.

Os dados ficam **apenas no seu navegador** (IndexedDB). Não há servidor, conta nem rastreamento.

## Funcionalidades

| Área | O que faz |
|---|---|
| **Boas-vindas** | Configuração em 3 etapas, modo exemplo e importação de backup |
| **Painel** | Calculadora rápida "quanto custa, em vida?", indicadores, semana média, fontes de renda, evolução dos gastos, tempo por categoria, progresso da independência financeira |
| **Valor da hora** | Várias fontes de renda (emprego, freela, negócio, projeto), bruto × líquido, faturamento × lucro, 13º/férias/feriados, consolidado ponderado e comparação |
| **Custo de uma compra** | Horas, jornadas, dias corridos, % da renda, % da vida e do trabalho restantes; parcelamento (Price) e recorrentes; comparação entre fontes |
| **Tempo livre** | Valor econômico do tempo (hora de trabalho ou valor personalizado), % do tempo livre semanal, desejada × obrigação |
| **Deslocamento** | Tempo e custo direto separados, custo de oportunidade, hora real, cenários presencial/híbrido/remoto |
| **Tempo de vida** | Tempo restante em todas as unidades, linha da vida em décadas, semana de 168 h, obrigações recorrentes, projeção da vida restante |
| **Aposentadoria** | Multiplicador (300×, 400×…), taxa real líquida (inflação, imposto, taxas), meses até a meta, aporte necessário, duração do patrimônio, cenários de 25 a 50 anos, gráfico de projeção |
| **Diário** | Registro único de compras, serviços, atividades e obrigações; busca, filtros, histórico por dia/semana/mês/ano |
| **Ajustes** | Perfil, tema claro/escuro, cotações (manual ou CoinGecko, opcional), exportar/importar JSON com validação, restaurar padrões, excluir tudo |

Moedas: BRL, USD, EUR, BTC e sats.

## Tecnologias

- **Nuxt 4** (Vue 3, Vite) em modo SPA estático, **TypeScript** estrito
- **CSS puro** com tokens de design (sem Tailwind e sem biblioteca de componentes)
- **Gráficos em SVG próprio**: leves, acessíveis e com paleta validada para daltonismo
- **IndexedDB** via `idb-keyval`; **zod** para validar importações
- **Vitest** para os testes das fórmulas e da persistência

As decisões de arquitetura estão explicadas em [`docs/PLANEJAMENTO.md`](docs/PLANEJAMENTO.md).

## Estrutura

```
core/            regras de negócio puras e testáveis (sem Vue)
  constants.ts   calendário (365,2425 dias; 4,348 semanas/mês)
  types.ts       modelos de dados
  income.ts      valor da hora, consolidado
  purchase.ts    dinheiro → tempo, parcelamento, recorrência
  freeTime.ts    valor do tempo livre
  commute.ts     deslocamento
  life.ts        expectativa, semana de 168 h, projeção
  retirement.ts  juros compostos, metas, duração
  journal.ts     custos dos registros, filtros, agrupamentos
  currency.ts    conversão, sats, CoinGecko
  format.ts      formatação pt-BR, leitura de números
  defaults.ts    estado inicial e dados de exemplo
persistence/     esquema zod, migração, repositório local
app/             interface Nuxt (pages, components, composables, assets/css)
tests/           testes Vitest
docs/            fórmulas e planejamento
```

## Executar localmente

Requer Node.js 22 ou mais recente.

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # testes das fórmulas
npm run typecheck    # checagem de tipos
npm run generate     # site estático em .output/public
npx serve .output/public   # pré-visualizar o build
```

## Publicar no GitHub Pages

O workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) testa, gera e publica o site a cada push em `main`.

1. Envie o projeto para um repositório no GitHub.
2. Em **Settings → Pages**, escolha **Source: GitHub Actions**.
3. Faça push em `main`. O site fica em `https://<usuario>.github.io/<repositorio>/`.

O caminho base é definido por `NUXT_APP_BASE_URL`, e o workflow usa `/<nome-do-repositório>/` automaticamente.
Para um repositório `<usuario>.github.io` ou domínio próprio, troque para `/`.
Para gerar manualmente: `NUXT_APP_BASE_URL=/meu-repo/ npm run generate` e publique `.output/public`.

Rotas profundas (ex.: `/meu-repo/diario`) funcionam porque o build inclui `404.html` com o app, que o GitHub Pages serve como fallback.

## Fórmulas

Documentação completa em [`docs/FORMULAS.md`](docs/FORMULAS.md). Princípios:

- Um mês nunca tem 4 semanas: usamos ano ÷ 12 e 52,1775 semanas/ano.
- Valor da hora = rendimento anual ÷ horas trabalhadas no ano (13º, férias e feriados incluídos).
- Faturamento ≠ lucro ≠ remuneração; bruto ≠ líquido. Quando faltam dados, a premissa usada é exibida.
- Custo financeiro e custo de oportunidade aparecem separados e nunca são somados.
- Tempo livre = 168 h − sono − trabalho − deslocamento − obrigações.
- Aposentadoria em valores reais (Fisher), com imposto e taxas; o multiplicador é apenas uma referência.

## Testes

`npm test` roda 47 testes que cobrem: horários e jornada noturna; o exemplo do enunciado (R$ 30,36/h; 230,6 h para o celular); 13º e férias; negócios; renda por projeto, hora e dia; consolidado; conversão dinheiro → tempo; Tabela Price e taxa implícita; idade, expectativa e semana de 168 h; projeção em duas fases (a soma fecha com as horas restantes); deslocamento sem dupla contagem; Fisher, metas, aporte e duração do patrimônio (inclusive inversas e casos de borda); moedas e sats; diário, filtros e semanas ISO; leitura de números pt-BR; backup (ida e volta, rejeições, padrões, referências quebradas, versão futura).

## Privacidade

- Nenhum dado pessoal ou financeiro sai do navegador.
- A única chamada externa é **opcional** (botão "Buscar cotação atual"): uma consulta pública de preço à CoinGecko, sem nenhum dado do usuário.
- Exporte backups periodicamente: limpar os dados do site apaga tudo. O app lembra quando o último backup tem mais de 30 dias.

## Próximos passos sugeridos

1. **PWA offline**: adicionar um service worker (ex.: `@vite-pwa/nuxt`); o manifesto e o ícone já existem.
2. **Android**: empacotar o build estático com Capacitor; `core/` e `persistence/` não dependem do navegador além do repositório.
3. **Backend e sincronização**: implementar um `StateRepository` remoto (mesmo formato do backup JSON), autenticação e resolução de conflitos por `updatedAt`.
4. **Inflação nos recorrentes**: reajustar projeções de despesas recorrentes pela inflação configurada.
5. **Metas e alertas**: limites mensais de "horas de vida gastas" por categoria.
6. **Importação de extratos** (OFX/CSV) para alimentar o diário.
7. **Tábuas de mortalidade completas** para expectativa condicional à idade.
8. **Internacionalização** (en/es), com os textos já concentrados nas páginas.

---

*As estimativas não são recomendação financeira.*
