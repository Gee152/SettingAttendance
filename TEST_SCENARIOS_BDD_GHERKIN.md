# 🧪 Cenários de Teste BDD / Gherkin — Análise Operacional & Gráficos

Documentação de especificação por comportamento (Behavior-Driven Development) para validação e testes funcionais dos gráficos, indicadores (KPIs) e persistência de dados do sistema **Setting Attendance**.

---

## 🎯 Funcionalidade: Métricas e Indicadores da Tela Principal (Dashboard)

### 📋 Contexto
```gherkin
Dado que o usuário está autenticado na plataforma
E acessa o dashboard principal na rota "/dashboard"
E existem propostas cadastradas no banco de dados com diferentes datas e status
```

---

### 🧪 Cenário 1.1: Cálculo e Exibição dos Cartões de KPI no Período Mensal (Padrão)
```gherkin
Cenário: Exibição correta dos 4 KPIs com filtro de 30 dias ativo
  Dado que a aba ativa de filtro é "MES"
  Quando o dashboard carrega as propostas dos últimos 30 dias
  Então o card "Contratos Ativos" deve exibir a quantidade total de contratos ativos no período
  E o card "Fluxo de Caixa" deve exibir a soma formatada em moeda (ex: "R$ 48.5k") de todos os contratos do período
  E o card "Taxa de Conversão" deve exibir a porcentagem de propostas com status "APROVADO" sobre o total do período
  E o card "Tempo de Processo" deve exibir o tempo médio decorrido entre "createdAt" e "updatedAt"
```

---

### 🧪 Cenário 1.2: Filtragem Temporal Dinâmica (DIA, SEM, MES)
```gherkin
Cenário: Alternância de filtro temporal para "DIA" e "SEM"
  Dado que o usuário visualiza o gráfico "Visão Geral de evolução de vendas"
  Quando o usuário clica no seletor "DIA"
  Então os dados do gráfico devem ser recalculados considerando apenas as últimas 24 horas
  E o eixo X deve apresentar intervalos de hora no formato "HH:00"
  Quando o usuário clica no seletor "SEM"
  Então os dados do gráfico devem ser recalculados considerando os últimos 7 dias
  E o eixo X deve apresentar os dias da semana (ex: "SEG", "TER", "QUA")
```

---

### 🧪 Cenário 1.3: Gráfico de Evolução de Vendas por Status (OverviewChart)
```gherkin
Cenário: Empilhamento de áreas por status de proposta
  Dado que o gráfico "OverviewChart" está renderizado
  Quando existirem propostas com status "PENDENTE", "EM_ANALISE", "APROVADO", "REJEITADO" e "CANCELADO"
  Então cada status deve possuir sua respectiva área colorida preenchida:
    | Status      | Cor Hexadecimal |
    | PENDENTE    | #F59E0B         |
    | EM_ANALISE  | #3B82F6         |
    | APROVADO    | #10B981         |
    | REJEITADO   | #EF4444         |
    | CANCELADO   | #6B7280         |
  E ao passar o mouse sobre o gráfico, o Tooltip deve exibir a contagem detalhada por status daquele ponto temporal
```

---

### 🧪 Cenário 1.4: Gráficos de Tipos de Contrato (SourcesChart & Breakdown)
```gherkin
Cenário: Distribuição de receita e volume por modalidade de plano
  Dado que existem contratos de "Saúde PME", "Odontológico PME", "Saúde PF" e "Odontológico PF"
  Quando o componente "SourcesChart" renderiza o gráfico de rosca
  Então o valor total no centro da rosca deve ser igual à soma de todos os contratos
  E a legenda inferior deve apresentar a porcentagem de faturamento de cada modalidade
  E o componente "TypeOfContractBreakdown" deve exibir barras de progresso proporcionais à quantidade de vidas/contratos
```

---

## 🎯 Funcionalidade: Navegação e Visualização da Página de Analytics

### 🧪 Cenário 2.1: Redirecionamento através dos Cards de KPI
```gherkin
Cenário: Redirecionamento ao clicar nos cards de métricas
  Dado que o usuário está na tela inicial "/dashboard"
  Quando o usuário clica no card "Fluxo de Caixa", "Taxa de Conversão" ou "Tempo de Processo"
  Então o navegador deve redirecionar para a rota "/dashboard/analytics"
  E a página de Analytics Operacional deve ser exibida
```

---

### 🧪 Cenário 2.2: Exibição dos 4 Gráficos Analíticos na View Analytics
```gherkin
Cenário: Validação dos gráficos na rota "/dashboard/analytics"
  Dado que o usuário está na rota "/dashboard/analytics"
  Quando os dados de propostas são carregados
  Então o gráfico "Fluxo de Caixa & Evolução de Receita" deve apresentar a curva de receita acumulada por data
  E o gráfico "Taxa de Conversão por Status" deve apresentar colunas comparativas de propostas
  E o gráfico "Tempo Médio por Etapa Operacional" deve apresentar as etapas em formato de barras horizontais
  E o gráfico "Distribuição por Categoria" deve apresentar a proporção em gráfico de pizza
```

---

## 🎯 Funcionalidade: Tratamento de Estado Vazio (Empty State)

### 🧪 Cenário 3.1: Comportamento quando o banco de dados não possui propostas
```gherkin
Cenário: Exibição de estado vazio limpo
  Dado que não existem propostas cadastradas no banco de dados
  Quando o usuário acessa o dashboard principal ou a tela de analytics
  Então o card "Contratos Ativos" deve exibir "0"
  E o card "Fluxo de Caixa" deve exibir "R$ 0.00"
  E o card "Taxa de Conversão" deve exibir "0.0%"
  E o card "Tempo de Processo" deve exibir "0m 0s"
  E os gráficos devem exibir a indicação "Nenhum cadastro encontrado_" ou "Nenhum contrato no período_"
```

---

## 🎯 Funcionalidade: Gestão de Usuários e Permissões (Root Master)

### 🧪 Cenário 4.1: Cadastro de Novo Usuário e Configuração Imediata
```gherkin
Cenário: Criação de usuário e atribuição de permissões no path "/dashboard/settings"
  Dado que o usuário logado possui perfil Root Master ("1")
  E acessa a rota "/dashboard/settings"
  Quando clica no botão "+ Criar Novo Usuário"
  E preenche o nome, e-mail, senha e perfil de acesso
  E submete o formulário de cadastro
  Então o usuário deve ser persistido no banco de dados
  E o novo usuário deve ser selecionado automaticamente no seletor customizado "CustomSelect"
  E o administrador pode alternar as permissões de "Leitura", "Escrita" e "Exclusão" nos 7 módulos
  E ao clicar em "Salvar Matriz de Permissões", as alterações devem ser salvas com sucesso
```

---

## 🎯 Funcionalidade: Gestão de Reajustes Contratuais Anuais (1 Ano & 2 Anos)

### 🧪 Cenário 5.1: Aviso Automático ao Corretor Responsável por Contratos de 1 e 2 Anos
```gherkin
Cenário: Geração de alertas de reajuste anual para o corretor responsável
  Dado que o banco PostgreSQL possui contratos ativos implantados há 1 ano ("PROP-2025-101") e 2 anos ("PROP-2024-201")
  E o corretor responsável pelo contrato é "gabriel victor camara campos"
  Quando a API "POST /listProposal" retorna todas as propostas ativas (limite padrão 500)
  Então o motor "analyzeProposalReadjustment" deve identificar os ciclos de "1º Ano Completo" e "2º Ano Completo"
  E classificar a urgência como "Reajuste Vencido", "Reajuste Hoje!", "Urgente (<= 10 dias)" ou "Próximo (<= 30 dias)"
  E o componente "NotificationBell" na TopBar deve exibir o contador na aba "Sob Minha Gestão"
  E o Dashboard principal deve exibir o "Banner de Aviso ao Corretor Responsável" com atalho para WhatsApp
```

### 🧪 Cenário 5.2: Paginação e Limite Padrão no Endpoint `POST /listProposal`
```gherkin
Cenário: Retorno completo de contratos históricos sem truncamento em 10 registros
  Dado que existem mais de 10 propostas ativas cadastradas no PostgreSQL (incluindo contratos de 1 e 2 anos atrás)
  Quando o cliente realiza uma requisição "POST /listProposal" sem especificar "limit"
  Então o "ListProposalUseCase" deve aplicar o limite padrão de 500 registros na página 1
  E retornar todos os contratos ativos históricos juntamente com os recentes
  Quando o cliente envia "{ page: 1, limit: 3, status: 'APROVADO' }"
  Então o "ListProposalController" deve repassar os parâmetros e retornar exatamente 3 registros filtrados
```

---

## 🎯 Funcionalidade: Kanban Minimalista & Perfil Unificado em Configurações

### 🧪 Cenário 6.1: Modo Colunas Minimalistas e Navegação de Perfil Unificada
```gherkin
Cenário: Alternância de visualização minimalista no Kanban e acesso direto às configurações da conta
  Dado que o usuário está autenticado no sistema
  Quando acessa "/dashboard/kanban" e seleciona "Colunas Minimalistas"
  Então os prospectos devem ser renderizados em colunas verticais compactas com drag-and-drop por etapa
  Quando clica na cápsula do seu usuário na TopBar
  Então o navegador deve navegar diretamente para "/dashboard/settings" sem modal intermediário
  E permitir edição inline de nome, e-mail e senha com sincronização imediata no contexto de autenticação
```

---

## 🎯 Funcionalidade: Hierarquia RBAC (Vendedor → Supervisor → Gerente/Root) & Escopo de Dados

### 🧪 Cenário 7.1: Restrição do Vendedor ao Kanban e Visibilidade Hierárquica no Backend
```gherkin
Cenário: Isolamento de dados por nível hierárquico e conversão de venda no Kanban
  Dado que existem usuários com papéis "VENDEDOR" (vinculados ao supervisor), "SUPERVISOR", "GERENTE" e "ROOT"
  Quando um "VENDEDOR" consulta "POST /listProposal" com seu token JWT
  Então o backend deve retornar apenas propostas/cards atribuídas a ele próprio ("broker")
  E retornar HTTP 403 se tentar excluir propostas ("POST /deleteProposal")
  Quando um "SUPERVISOR" consulta "POST /listProposal" com seu token JWT
  Então o backend deve retornar suas vendas e as dos vendedores subordinados vinculados pelo "supervisor_id"
  Quando "GERENTE" ou "ROOT" consulta "POST /listProposal" ou acessa "/dashboard/analytics"
  Então deve visualizar todas as vendas com filtros e gráfico por Vendedor e Supervisor (quem vendeu, quando, produto e valor)
```

---

## ⚙️ Execução dos Testes Automatizados (Backend)

* **Testes Unitários (UseCases & Repositórios Mockados):**
  ```bash
  cd SettingAttendance && npm test
  ```
* **Testes de Integração HTTP + PostgreSQL Real:**
  ```bash
  cd SettingAttendance && npm run test:integration
  ```
