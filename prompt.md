# Projeto: Calculadora do Custo da Vida — Quanto da sua vida custa cada escolha?

Quero que você desenvolva um site estático, moderno, responsivo e funcional, cuja proposta principal é ajudar os homens a compreenderem o verdadeiro custo das coisas: não apenas em dinheiro, mas também em tempo de vida.

A ideia é criar uma ferramenta que transforme dinheiro em tempo, permitindo que o usuário visualize quantas horas, dias, meses ou anos de sua vida precisa dedicar para adquirir um bem, contratar um serviço, realizar uma atividade ou tomar determinada decisão.

O projeto será inicialmente um MVP completo, publicado gratuitamente no GitHub Pages, com possibilidade de evoluir futuramente para um aplicativo Android ou uma plataforma web com backend e frontend.

Não quero apenas uma calculadora simples. Quero uma ferramenta de reflexão financeira e pessoal, que ajude o usuário a tomar decisões mais conscientes sobre como utiliza seu dinheiro e, principalmente, seu tempo.

---

# 1\. Conceito e proposta de valor

O conceito central do sistema é:

**Tudo tem um preço em dinheiro, mas também tem um preço em tempo de vida.**

Por exemplo:

- Um homem ganha R$ 6.600,00 por mês.
- Trabalha de segunda a sexta-feira, das 7h às 17h.
- Deseja comprar um celular de R$ 7.000,00.

O sistema deve calcular quantas horas de trabalho são necessárias para pagar esse celular, considerando o rendimento real por hora.

Em vez de mostrar apenas que o celular custa R$ 7.000,00, o sistema deverá apresentar algo como:

"Esse celular custa aproximadamente X horas da sua vida trabalhando."

O cálculo deve considerar as informações reais do usuário, incluindo jornada de trabalho, intervalos, dias trabalhados e remuneração.

Outro exemplo:

Um Homem poderia passar o sábado descansando, aproveitando seu tempo livre ou fazendo algo de que gosta. Entretanto, surge um compromisso que ela não deseja realizar.

Ela poderá registrar essa atividade e visualizar:

- Quanto tempo precisará dedicar à atividade.
- Quanto esse tempo representa financeiramente.
- Qual é o custo de oportunidade daquela escolha.
- Quanto do seu tempo livre está sendo comprometido.

O objetivo não é atribuir um preço moral às relações pessoais, mas oferecer uma maneira de visualizar o custo de oportunidade do próprio tempo.

---

# 2\. Perfil e configurações do usuário

Na primeira utilização, o usuário deverá configurar seu perfil.

Informações:

- Nome.
- Idade atual.
- Data de nascimento (opcional, para calcular a idade automaticamente).
- País.
- Moeda principal.
- Expectativa de vida estimada.
- Preferência de visualização do tempo.

## Moedas suportadas

O usuário poderá escolher como deseja visualizar seus valores:

- Real brasileiro (BRL).
- Dólar americano (USD).
- Euro (EUR).
- Bitcoin (BTC).
- Satoshis (sats).

Para moedas tradicionais e Bitcoin, permitir que o usuário configure taxas de conversão manualmente ou utilize uma fonte de cotação externa opcional. O sistema deve funcionar mesmo sem conexão com serviços externos.

## Configuração da expectativa de vida

O sistema deverá trabalhar com uma estimativa de expectativa de vida configurável.

O usuário poderá informar quantos anos espera viver.

Também deverá existir uma estimativa inicial sugerida pelo sistema, devidamente identificada como uma hipótese estatística, e não como uma previsão individual.

Com isso, o sistema calculará:

- Idade atual.
- Anos já vividos.
- Anos restantes estimados.
- Meses restantes.
- Dias restantes.
- Horas restantes.
- Décadas vividas.
- Décadas restantes.

Permitir que o usuário escolha a unidade de tempo principal utilizada na interface:

- Décadas.
- Anos.
- Meses.
- Dias.
- Horas.

Essa configuração deverá ficar disponível na tela de configurações.

---

# 3\. Calculadora do valor da hora de trabalho

Essa será uma das funcionalidades centrais do sistema.

O usuário deverá conseguir cadastrar todas as suas fontes de renda.

Exemplos:

- Emprego formal.
- Trabalho freelancer.
- Programação.
- Marcenaria.
- Empreendimentos próprios.
- Consultorias.
- Prestação de serviços.
- Outras atividades remuneradas.

Cada fonte de renda deverá possuir suas próprias configurações:

- Nome da atividade.
- Rendimento mensal, semanal, diário ou por projeto.
- Dias trabalhados.
- Horário de início.
- Horário de término.
- Intervalos.
- Horas efetivamente trabalhadas.
- Despesas relacionadas à atividade, quando aplicável.

O sistema deverá calcular:

1. Valor bruto por hora.
2. Valor líquido por hora, quando houver informações suficientes.
3. Valor por dia.
4. Valor por semana.
5. Valor por mês.
6. Valor por ano.

O usuário poderá visualizar o valor da hora de cada fonte de renda separadamente.

Também deverá existir um cálculo consolidado considerando todas as fontes de renda.

É importante diferenciar faturamento, lucro e remuneração pessoal. Por exemplo, no caso de um empreendimento, o faturamento não deve ser tratado automaticamente como dinheiro que o proprietário efetivamente recebe.

---

# 4\. Calculadora do custo dos bens e serviços em tempo de vida

Criar uma área em que o usuário possa cadastrar qualquer bem, serviço ou despesa e descobrir quanto aquilo representa em dinheiro e tempo.

Exemplos:

- Celular.
- Computador.
- Carro.
- Casa.
- Viagem.
- Assinaturas.
- Restaurantes.
- Roupas.
- Serviços.
- Presentes.
- Compras recorrentes.

Informações de cada registro:

- Nome.
- Categoria.
- Preço.
- Moeda.
- Data da compra ou contratação.
- Forma de pagamento.
- Fonte de renda utilizada para o cálculo.
- Observações.
- Se é uma compra única ou recorrente.

Resultados:

- Preço em dinheiro.
- Quantidade de horas de trabalho necessárias.
- Quantidade de dias de trabalho.
- Quantidade de dias corridos equivalentes.
- Percentual da renda mensal comprometido.
- Percentual da vida restante estimada que representa, quando aplicável.

Permitir comparar diferentes fontes de renda.

Por exemplo: quanto tempo preciso trabalhar como programador para comprar determinado produto? E quanto tempo precisaria trabalhar com minha atividade de marcenaria?

Também permitir visualizar o custo de uma compra parcelada, diferenciando o valor total do compromisso financeiro mensal.

---

# 5\. Calculadora do custo do tempo livre

Criar uma funcionalidade para calcular o valor econômico do tempo livre.

O usuário poderá registrar atividades que ocupam seu tempo fora do trabalho.

Exemplos:

- Compromissos familiares.
- Deslocamentos pessoais.
- Tarefas domésticas.
- Atividades que não gostaria de realizar.
- Obrigações sociais.
- Atividades voluntárias.
- Momentos de lazer.

Informações:

- Nome da atividade.
- Duração.
- Data.
- Categoria.
- Se era uma atividade desejada ou uma obrigação.
- Observações.

O sistema deverá mostrar:

- Tempo consumido.
- Valor econômico equivalente daquele tempo.
- Percentual do tempo livre comprometido.
- Comparação com a jornada de trabalho.

É importante permitir diferentes métodos de cálculo:

**Método 1 — Valor da hora de trabalho**

Utilizar o valor líquido da hora de trabalho como referência.

**Método 2 — Valor personalizado do tempo livre**

Permitir que o usuário defina quanto considera que vale uma hora do seu tempo livre.

O sistema deverá deixar claro que esse valor representa uma referência econômica ou custo de oportunidade, e não necessariamente dinheiro efetivamente gasto ou recebido.

---

# 6\. Calculadora do custo do deslocamento até o trabalho

Criar uma ferramenta específica para calcular o custo financeiro e temporal do deslocamento.

Informações:

- Tempo de ida.
- Tempo de volta.
- Dias de deslocamento por semana.
- Meio de transporte.
- Gastos com combustível.
- Transporte público.
- Estacionamento.
- Pedágios.
- Outros custos.

O sistema deverá apresentar:

- Tempo gasto diariamente.
- Tempo gasto semanalmente.
- Tempo gasto mensalmente.
- Tempo gasto anualmente.
- Tempo acumulado durante a vida profissional.
- Custo financeiro mensal.
- Custo financeiro anual.
- Custo econômico do tempo de deslocamento.

Também permitir que o usuário compare diferentes cenários, como trabalhar presencialmente, remotamente ou em outro local.

Evitar contabilizar duas vezes o mesmo custo: o gasto direto com transporte deve ser apresentado separadamente do custo de oportunidade do tempo.

---

# 7\. Calculadora de tempo livre e tempo disponível na vida

Quero uma funcionalidade que mostre quanto tempo o usuário realmente tem disponível para aproveitar a vida.

O sistema deverá considerar:

- Expectativa de vida.
- Idade atual.
- Horas de trabalho por dia.
- Dias trabalhados por semana.
- Tempo de deslocamento.
- Horas de sono.
- Outras atividades recorrentes, caso o usuário queira cadastrá-las.

A partir dessas informações, calcular estimativas de tempo livre:

- Por dia.
- Por semana.
- Por mês.
- Por ano.
- Por década.
- Durante toda a vida restante.

Mostrar também o total de horas dedicadas ao trabalho, deslocamento e sono ao longo da vida estimada.

Apresentar os resultados em visualizações simples e intuitivas.

Exemplo de indicadores:

- Tempo já vivido.
- Tempo restante estimado.
- Tempo dedicado ao trabalho.
- Tempo dedicado ao deslocamento.
- Tempo dedicado ao sono.
- Tempo potencialmente livre.

Não tratar todo o tempo que não é trabalho como tempo livre. Considerar separadamente sono, deslocamentos e outras obrigações cadastradas.

Os resultados devem ser apresentados como estimativas, deixando explícitas as premissas utilizadas.

---

# 8\. Planejamento de aposentadoria independente

Criar uma calculadora que permita ao usuário planejar sua independência financeira e estimar quanto tempo levaria para acumular patrimônio suficiente para custear sua aposentadoria.

Quero utilizar como referência inicial a regra de multiplicar o custo mensal por 300.

Exemplo:

Se o usuário deseja receber R$ 6.600,00 por mês durante a aposentadoria:

R$ 6.600 × 300 = R$ 1.980.000.

O usuário deverá conseguir alterar esse multiplicador.

Exemplos:

- 300 vezes o custo mensal.
- 400 vezes o custo mensal.
- 500 vezes o custo mensal.

O sistema deverá permitir configurar:

- Renda mensal desejada na aposentadoria.
- Patrimônio já acumulado.
- Valor mensal que pretende investir.
- Percentual da renda que pretende investir.
- Rentabilidade anual estimada.
- Inflação estimada.
- Multiplicador desejado.
- Idade atual.
- Idade desejada para aposentadoria.

Calcular:

- Patrimônio necessário.
- Quanto falta acumular.
- Quanto precisa investir mensalmente.
- Quanto tempo levaria para alcançar a meta.
- Idade estimada em que alcançaria a independência financeira.
- Quanto tempo o patrimônio poderia durar.

Permitir que o usuário altere o multiplicador e compare cenários de aposentadoria de 25, 30, 35 ou mais anos.

Importante: diferenciar o cálculo simplificado de 300 vezes a despesa mensal de uma projeção financeira que considere inflação, rentabilidade, impostos, custos e retiradas. Não apresentar a regra de 300 vezes como garantia de aposentadoria sustentável.

Utilizar juros compostos nas simulações, deixando as premissas explícitas.

---

# 9\. Diário do custo de vida

Criar uma área central em que o usuário possa registrar acontecimentos, compras, atividades e decisões do cotidiano.

A ideia é que ele possa adicionar praticamente qualquer coisa que aconteça em sua vida e descobrir seu custo em tempo e dinheiro.

Cada registro deverá permitir:

- Nome.
- Descrição.
- Categoria.
- Valor financeiro.
- Duração em horas e minutos.
- Data.
- Tipo de evento.
- Fonte de renda utilizada como referência.
- Observações.

O sistema deverá identificar se o registro representa:

- Uma compra.
- Um serviço.
- Uma atividade.
- Uma obrigação.
- Um deslocamento.
- Uma experiência.
- Uma despesa recorrente.
- Outro acontecimento.

Apresentar o custo em dinheiro e em tempo de vida, quando aplicável.

Permitir editar, excluir, filtrar e pesquisar os registros.

Criar um histórico com totais diários, semanais, mensais e anuais.

---

# 10\. Dashboard principal

Criar um painel inicial que reúna os indicadores mais importantes do usuário.

Quero uma interface limpa, com boa hierarquia visual e sem excesso de informações.

Sugestões de indicadores:

- Valor da hora de trabalho.
- Renda mensal total.
- Patrimônio acumulado para aposentadoria.
- Tempo de vida estimado restante.
- Horas livres por semana.
- Horas trabalhadas por mês.
- Tempo gasto em deslocamento.
- Custo dos bens e serviços cadastrados.
- Tempo de vida consumido em atividades registradas.

Criar gráficos para visualizar:

- Distribuição do tempo de vida.
- Distribuição das fontes de renda.
- Evolução dos gastos.
- Relação entre dinheiro e tempo.
- Progresso da aposentadoria.

Incluir uma visão geral com a seguinte pergunta como inspiração:

**"Se você soubesse exatamente quanto da sua vida custa cada escolha, o que faria diferente?"**

---

# 11\. Configurações e gerenciamento de dados

O projeto deverá funcionar integralmente como um site estático.

Não utilizar backend nesta primeira versão.

Os dados do usuário deverão ser armazenados localmente no navegador, preferencialmente utilizando IndexedDB ou outra solução adequada.

Criar funcionalidades para:

- Salvar automaticamente as alterações.
- Exportar todos os dados em arquivo JSON.
- Importar um arquivo JSON anteriormente exportado.
- Validar os dados antes da importação.
- Avisar antes de substituir informações existentes.
- Restaurar configurações padrão.
- Excluir todos os dados locais.
- Exibir a última data de backup.

A estrutura de dados deverá ser organizada e preparada para uma futura migração para backend.

O usuário deve ter controle sobre seus dados.

Não enviar informações pessoais ou financeiras para servidores externos.

Caso alguma funcionalidade dependa de uma API externa, ela deverá ser opcional e nunca impedir o funcionamento das funcionalidades principais.

---

# 12\. Design e experiência do usuário (UX/UI)

Quero um produto com aparência profissional, moderno e minimalista.

Cor principal obrigatória:

**#0066CC**

Utilizar essa cor como identidade visual, combinando-a com tons neutros, fundos claros, tipografia legível e cores semânticas para indicadores.

Diretrizes:

- Interface simples e objetiva.
- Excelente hierarquia visual.
- Layout responsivo.
- Experiência mobile-first.
- Navegação intuitiva.
- Componentes consistentes.
- Gráficos fáceis de interpretar.
- Formulários rápidos.
- Feedback visual para ações.
- Estados vazios bem projetados.
- Boa acessibilidade.
- Contraste adequado.
- Animações discretas e funcionais.
- Evitar poluição visual.
- Evitar excesso de cards e informações simultâneas.

Quero que pareça um produto SaaS profissional, mesmo sendo um site estático.

Criar uma identidade visual coerente, incluindo:

- Logotipo tipográfico simples.
- Ícone do aplicativo.
- Paleta de cores.
- Sistema de espaçamento.
- Tipografia.
- Componentes reutilizáveis.
- Padrões para gráficos e indicadores.

A navegação deve ser organizada em seções claras, sem sobrecarregar o usuário.

---

# 13\. Arquitetura e tecnologias

O projeto deverá ser desenvolvido utilizando tecnologias modernas, mas sem complexidade desnecessária.

Priorizar:

- Nuxt.
- TypeScript.
- Vite.
- CSS puro (sem Tailwind).
- Biblioteca de componentes adequada.
- Biblioteca de gráficos adequada.
- IndexedDB para persistência local, se apropriado.

Você poderá sugerir tecnologias diferentes caso exista uma justificativa técnica relevante.

Requisitos:

- Compatibilidade com GitHub Pages.
- Configuração correta do caminho base do Vite para publicação em repositório.
- Aplicação totalmente estática.
- Nenhuma dependência obrigatória de backend.
- Estrutura modular.
- Código limpo.
- Componentes reutilizáveis.
- Separação entre interface, regras de negócio e persistência.
- Tipagem consistente.
- Tratamento de erros.
- Validação de formulários.
- Testes das principais fórmulas matemáticas.

Organizar o código para facilitar uma futura evolução para:

1. Aplicativo Android.
2. Aplicativo PWA.
3. Backend e banco de dados.
4. Sincronização entre dispositivos.
5. Autenticação de usuários.

Evitar acoplamento desnecessário entre a lógica de negócio e a interface.

---

# 14\. Precisão dos cálculos e regras de negócio

Essa parte é extremamente importante.

Não quero apenas números apresentados na tela. Quero cálculos matematicamente coerentes.

Defina claramente as fórmulas utilizadas.

Considere as diferenças entre:

- Horas trabalhadas e horas disponíveis.
- Salário bruto e salário líquido.
- Faturamento e lucro.
- Tempo de trabalho e tempo livre.
- Custo financeiro e custo de oportunidade.
- Dias úteis e dias corridos.
- Despesas recorrentes e despesas pontuais.
- Valores nominais e valores corrigidos pela inflação.

Evite assumir que um mês possui exatamente quatro semanas.

Permita que o usuário personalize as premissas de cada cálculo.

Quando não houver informações suficientes, informe quais premissas foram utilizadas.

Todos os cálculos devem ser centralizados em funções independentes e testáveis.

---

# 15\. Escopo do MVP

Quero um MVP realmente funcional, não apenas um protótipo visual.

Todas as funcionalidades descritas devem ter uma implementação utilizável.

Priorize a entrega em etapas:

**Etapa 1 — Fundação**

- Configuração inicial do usuário.
- Perfil e preferências.
- Persistência local.
- Sistema de exportação e importação JSON.
- Estrutura de navegação.

**Etapa 2 — Calculadoras fundamentais**

- Valor da hora de trabalho.
- Múltiplas fontes de renda.
- Custo dos bens e serviços.
- Custo do tempo livre.
- Custo de deslocamento.

**Etapa 3 — Planejamento de vida**

- Expectativa de vida.
- Distribuição do tempo.
- Cálculo do tempo livre.
- Planejamento de aposentadoria.

**Etapa 4 — Diário e dashboard**

- Registro de acontecimentos.
- Histórico.
- Indicadores.
- Gráficos.
- Filtros e pesquisas.

**Etapa 5 — Refinamento**

- Responsividade.
- Acessibilidade.
- Testes.
- Otimização.
- Documentação.
- Preparação para GitHub Pages.

---

# 16\. Como quero que você trabalhe

Antes de começar a implementar, pense cuidadosamente sobre o produto.

Não comece simplesmente criando componentes e telas sem planejamento.

Quero que você:

1. Analise profundamente a proposta.
2. Identifique funcionalidades que estejam faltando.
3. Identifique possíveis inconsistências nos cálculos.
4. Pesquise boas práticas e bibliotecas adequadas.
5. Avalie a melhor arquitetura para um projeto estático.
6. Proponha uma estrutura de pastas.
7. Defina os modelos de dados.
8. Defina as fórmulas matemáticas.
9. Planeje a experiência do usuário.
10. Implemente o projeto de maneira organizada.

Se identificar oportunidades de melhorar a ideia original, proponha melhorias que mantenham o conceito central.

Não simplifique funcionalidades importantes sem justificar.

Não crie botões sem funcionamento, gráficos com dados fictícios apresentados como reais ou telas que não estejam conectadas às regras de negócio.

Utilize dados demonstrativos apenas quando necessário, deixando claro que são exemplos.

Ao finalizar, quero:

- Projeto completo e funcional.
- Código organizado.
- README.md explicando o projeto.
- Instruções para executar localmente.
- Instruções para publicar no GitHub Pages.
- Documentação das fórmulas.
- Testes das principais funcionalidades.
- Orientações para futuras evoluções.

**Resultado esperado:**

Um produto chamado provisoriamente de "Custo da Vida", no qual qualquer homem possa descobrir quanto suas escolhas custam em dinheiro, horas de trabalho e tempo de vida.

A experiência deve fazer o usuário refletir sobre uma questão fundamental:

**"Estou trocando meu tempo de vida por coisas que realmente valem a pena?"**

## Algumas melhorias importantes que acrescentei à sua ideia

Além de organizar os requisitos, fiz algumas escolhas de produto que considero importantes:

1. Diferenciar o valor da hora trabalhada do valor da hora livre. Seu tempo livre não precisa ter o mesmo valor econômico da sua hora de trabalho. Por isso, a ferramenta deve permitir os dois cálculos.

2. Não confundir faturamento com renda. Se alguém tem uma marcenaria, por exemplo, faturar R$ 10 mil não significa ganhar R$ 10 mil. É necessário considerar custos e lucro.

3. Evitar dupla contagem do deslocamento. O combustível e o tempo gasto no trânsito são custos diferentes e precisam aparecer separadamente.

4. Tratar aposentadoria como projeção, não promessa. A regra dos 300 meses é uma referência simplificada. Inflação, rentabilidade e retiradas precisam ser consideradas.

5. Criar um diário de acontecimentos. Essa pode ser uma das funcionalidades mais interessantes do produto, pois permite que o usuário registre situações reais e descubra o custo de suas escolhas.

## Minha recomendação de posicionamento

Eu exploraria uma identidade de produto que não pareça simplesmente mais um aplicativo de controle financeiro.

# TEMPO

# Quanto da sua vida custa cada escolha?

Seu dinheiro tem um valor. Seu tempo também. Descubra quanto você está trocando por cada coisa.

EXEMPLO DE UMA COMPRA

# R$ 7.000,00

Um celular e o tempo de vida necessário para comprá-lo.

Conceito visual ilustrativo de identidade e posicionamento.

Minha sugestão: não faça o produto girar em torno de dinheiro. Faça girar em torno do tempo. O dinheiro é apenas uma unidade de conversão para ajudar o usuário a entender o custo das próprias escolhas.

Esse posicionamento pode tornar o projeto muito mais interessante, memorável e diferente dos aplicativos financeiros tradicionais.

Quero que pense no site primeiro na versão de celular e depois na de computador.

Pense calmamente, analise, pesquise para encontrar a melhor forma de desenvolver esse projeto.