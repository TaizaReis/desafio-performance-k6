# Testes de Performance com K6 - API de eCommerce

Projeto desenvolvido para o desafio da disciplina de Automação de Testes de Performance, utilizando o **K6** para testar a API `ecommerce_performance_lab_api`.

A ideia do teste foi simular dois comportamentos acontecendo em paralelo na API: uma jornada completa de compra (cadastro, login, adicionar item ao carrinho, criar pedido e listar pedidos) e consultas constantes ao catálogo de produtos.

## Como está organizado o projeto

Separei o código dentro da pasta `test/k6/` para ficar mais fácil de dar manutenção e reaproveitar as requisições:

```text
test/k6/
├── fixtures/
│   └── searchQueries.json       # Massa de dados externa para buscas
├── helpers/
│   ├── config.js                # URL base, cenários de carga e thresholds
│   ├── dataGenerator.js         # Geração de usuário único e item aleatório
│   └── requests/
│       ├── authRequests.js      # Chamadas de cadastro e login
│       ├── catalogRequests.js   # Chamadas de produtos, busca e estoque
│       └── orderRequests.js     # Chamadas de carrinho e pedidos
└── tests/
    └── performance.test.js      # Arquivo principal que executa os fluxos
```

## Como rodar o projeto

1. Primeiro, é necessário subir a API [ecommerce_performance_lab_api](https://github.com/tiagotaq/ecommerce_performance_lab_api) localmente na porta `3000`:
   ```bash
   npm install
   npm start
   ```

2. Com o K6 instalado na máquina, execute o teste na raiz deste repositório:
   ```bash
   k6 run test/k6/tests/performance.test.js
   ```

3. Para rodar passando a variável de ambiente e já gerar o relatório HTML do Web Dashboard:

   **No Git Bash / Linux / Mac:**
   ```bash
   BASE_URL=http://localhost:3000 K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_PERIOD=2s K6_WEB_DASHBOARD_EXPORT=relatorio-k6.html k6 run test/k6/tests/performance.test.js
   ```

   **No PowerShell:**
   ```powershell
   $env:BASE_URL="http://localhost:3000"
   $env:K6_WEB_DASHBOARD="true"
   $env:K6_WEB_DASHBOARD_PERIOD="2s"
   $env:K6_WEB_DASHBOARD_EXPORT="relatorio-k6.html"
   k6 run test/k6/tests/performance.test.js
   ```

---

## Onde apliquei cada conceito no código

- **Ramp-up e Ramp-down (`stages`)**
  Configurei no arquivo `test/k6/helpers/config.js`, dentro da propriedade `stages` dos dois cenários. Em ambos, a carga sobe gradualmente por 15s, mantém por 30s e reduz nos últimos 15s.

- **Think Time (`sleep`)**
  Apliquei o `sleep(1)` no arquivo `test/k6/tests/performance.test.js`, dentro da função `closedModelFlow`, para simular a pausa do usuário entre uma ação e outra. No cenário de modelo aberto (`openModelFlow`) deixei sem `sleep` de propósito, para não atrapalhar a taxa de requisições por segundo.

- **Checks**
  Estão no arquivo `test/k6/tests/performance.test.js`, logo após cada requisição, validando os status HTTP esperados (200/201) e garantindo que o `POST /auth/login` devolveu o `token`.

- **Thresholds**
  Configurados em `test/k6/helpers/config.js` seguindo o SLO pedido no trabalho: tempo médio até 400ms (`avg<=400`) e taxa de falhas até 1% (`rate<=0.01`). Coloquei thresholds globais, nas métricas customizadas e também separados por `tags` de cada endpoint para facilitar a identificação de problemas.

- **Geração dinâmica de dados únicos**
  Criei a função `generateUniqueUser()` em `test/k6/helpers/dataGenerator.js`. Para evitar e-mails repetidos no `POST /auth/register`, juntei `exec.vu.idInTest` e `exec.vu.iterationInInstance` (do módulo `k6/execution`) com `Date.now()`.

- **Reaproveitamento de dados de outra request**
  Em `test/k6/tests/performance.test.js` (na função `closedModelFlow`), faço o login do usuário recém-cadastrado, extraio o JWT com `resLogin.json('token')` e envio esse token no header `Authorization: Bearer <token>` das requisições de carrinho (`POST /cart/items`) e pedidos (`POST /orders` e `GET /orders`).

- **Variáveis de ambiente**
  No arquivo `test/k6/helpers/config.js`, defini `export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000'`. Assim dá para trocar a URL pelo terminal com `-e BASE_URL=...` ou rodar direto usando o padrão local.

- **Massa de dados externa com `SharedArray` (Data Driven Test)**
  Criei o arquivo `test/k6/fixtures/searchQueries.json` com diferentes filtros de busca de produtos. No `test/k6/tests/performance.test.js`, carrego esse JSON usando `new SharedArray(...)` para compartilhar a massa em memória entre os VUs no cenário de catálogo.

- **Uso da função `setup`**
  Implementada em `test/k6/tests/performance.test.js` (`export function setup()`). Ela roda uma única vez antes da carga começar, faz login com o usuário padrão da API, busca os produtos existentes e retorna os `productIds` reais (via `data`) para serem usados durante o teste.

- **Métricas customizadas**
  Criadas no topo de `test/k6/tests/performance.test.js` usando `k6/metrics`:
  - `Trend`: `post_orders_duration` e `get_search_duration` (para acompanhar a duração específica desses endpoints);
  - `Counter`: `post_orders_reqs` (para contar o total de tentativas de criação de pedido);
  - `Rate`: `post_orders_failed` (para medir a taxa de erro especificamente do `POST /orders`).

- **Modelo Fechado (baseado em VUs)**
  Configurado em `test/k6/helpers/config.js` no cenário `jornada_compra_modelo_fechado`, usando o executor `ramping-vus` (subindo até 10 VUs) que executa a função `closedModelFlow`.

- **Modelo Aberto (baseado em Throughput)**
  Configurado em `test/k6/helpers/config.js` no cenário `catalogo_modelo_aberto`, usando o executor `ramping-arrival-rate` com `timeUnit: '1s'`, `preAllocatedVUs: 10` e `maxVUs: 50`, executando a função `openModelFlow`.

- **Modularização de testes**
  Em vez de deixar tudo em um arquivo só, separei as configurações em `helpers/config.js`, a geração de dados em `helpers/dataGenerator.js`, a massa em `fixtures/searchQueries.json` e as requisições HTTP por domínio dentro de `helpers/requests/` (`authRequests.js`, `catalogRequests.js` e `orderRequests.js`), importando tudo no `tests/performance.test.js`.