import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { Trend, Counter, Rate } from 'k6/metrics';
import { options } from '../helpers/config.js';
import { generateUniqueUser, getRandomItem } from '../helpers/dataGenerator.js';
import { registerUser, loginUser } from '../helpers/requests/authRequests.js';
import { listProducts, searchProducts, getProductStock } from '../helpers/requests/catalogRequests.js';
import { addToCart, createOrder, listOrders } from '../helpers/requests/orderRequests.js';

export { options };

const searchQueries = new SharedArray('searchQueries', () =>
  JSON.parse(open('../fixtures/searchQueries.json'))
);

const postOrdersDuration = new Trend('post_orders_duration', true);
const postOrdersReqs = new Counter('post_orders_reqs');
const postOrdersFailed = new Rate('post_orders_failed');
const getSearchDuration = new Trend('get_search_duration', true);

export function setup() {
  const resLogin = loginUser('admin@ecommerce.local', '123456');
  const adminToken = resLogin.json('token');

  const resProducts = listProducts(1, 20);
  const items = resProducts.json('items') || [];
  const productIds = items.map((p) => p.id);

  return {
    adminToken,
    productIds: productIds.length > 0 ? productIds : [1, 2, 3],
  };
}

// Cenário 1: Modelo Fechado (VUs)
export function closedModelFlow(data) {
  const newUser = generateUniqueUser();
  const resRegister = registerUser(newUser);
  check(resRegister, {
    'POST /auth/register status 201 ou 200': (r) => r.status === 201 || r.status === 200,
  });

  const resLogin = loginUser(newUser.email, newUser.password);
  check(resLogin, {
    'POST /auth/login status 200': (r) => r.status === 200,
    'POST /auth/login retornou token': (r) => r.json('token') !== undefined,
  });
  const token = resLogin.json('token') || data.adminToken;

  sleep(1);

  const productId = getRandomItem(data.productIds);
  const resCart = addToCart(token, productId, 1);
  check(resCart, {
    'POST /cart/items status 200 ou 201': (r) => r.status === 200 || r.status === 201,
  });

  sleep(1);

  const resOrder = createOrder(token);
  postOrdersDuration.add(resOrder.timings.duration);
  postOrdersReqs.add(1);
  postOrdersFailed.add(resOrder.status < 200 || resOrder.status >= 400);

  check(resOrder, {
    'POST /orders status 201 ou 200': (r) => r.status === 201 || r.status === 200,
  });

  sleep(1);

  const resListOrders = listOrders(token);
  check(resListOrders, {
    'GET /orders status 200': (r) => r.status === 200,
  });

  sleep(1);
}

// Cenário 2: Modelo Aberto (Throughput) - sem sleep
export function openModelFlow(data) {
  const query = getRandomItem(searchQueries);
  const productId = getRandomItem(data.productIds);

  const resList = listProducts(1, 10);
  check(resList, {
    'GET /products status 200': (r) => r.status === 200,
  });

  const resSearch = searchProducts(query);
  getSearchDuration.add(resSearch.timings.duration);
  check(resSearch, {
    'GET /search/products status 200': (r) => r.status === 200,
  });

  const resStock = getProductStock(productId);
  check(resStock, {
    'GET /products/:id/stock status 200': (r) => r.status === 200,
  });
}