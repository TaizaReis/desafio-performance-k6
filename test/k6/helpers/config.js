export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  scenarios: {
    // Modelo Fechado: baseado em quantidade de VUs com Ramp-up, Platô e Ramp-down
    jornada_compra_modelo_fechado: {
      executor: 'ramping-vus',
      exec: 'closedModelFlow',
      startVUs: 0,
      stages: [
        { duration: '15s', target: 10 }, // Ramp-up
        { duration: '30s', target: 10 }, // Platô (Steady State)
        { duration: '15s', target: 0 },  // Ramp-down
      ],
    },
    // Modelo Aberto: baseado em Throughput (iterações/s) com Ramp-up e Ramp-down (SEM sleep)
    catalogo_modelo_aberto: {
      executor: 'ramping-arrival-rate',
      exec: 'openModelFlow',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: 10,
      maxVUs: 50,
      stages: [
        { duration: '15s', target: 5 },  // Ramp-up
        { duration: '30s', target: 5 },  // Platô
        { duration: '15s', target: 1 },  // Ramp-down
      ],
    },
  },
  // Thresholds alinhados ao SLO do trabalho (média <= 400ms e erro <= 1%)
  thresholds: {
    http_req_duration: ['avg<=400', 'p(95)<800'],
    http_req_failed: ['rate<=0.01'],
    post_orders_duration: ['avg<=400'],
    post_orders_failed: ['rate<=0.01'],
    get_search_duration: ['avg<=400'],
    // Thresholds por endpoint (tag) para identificar facilmente os problemas do Bônus
    'http_req_duration{endpoint:GET_products}': ['avg<=400'],
    'http_req_failed{endpoint:GET_products}': ['rate<=0.01'],
    'http_req_duration{endpoint:GET_search_products}': ['avg<=400'],
    'http_req_failed{endpoint:GET_search_products}': ['rate<=0.01'],
    'http_req_duration{endpoint:GET_product_stock}': ['avg<=400'],
    'http_req_failed{endpoint:GET_product_stock}': ['rate<=0.01'],
    'http_req_duration{endpoint:POST_cart_items}': ['avg<=400'],
    'http_req_failed{endpoint:POST_cart_items}': ['rate<=0.01'],
    'http_req_duration{endpoint:POST_orders}': ['avg<=400'],
    'http_req_failed{endpoint:POST_orders}': ['rate<=0.01'],
    'http_req_duration{endpoint:GET_orders}': ['avg<=400'],
    'http_req_failed{endpoint:GET_orders}': ['rate<=0.01'],
  },
};