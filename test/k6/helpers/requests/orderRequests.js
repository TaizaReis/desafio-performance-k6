import http from 'k6/http';
import { BASE_URL } from '../config.js';

export function addToCart(token, productId, quantity = 1) {
  return http.post(
    `${BASE_URL}/cart/items`,
    JSON.stringify({ productId, quantity }),
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      tags: { endpoint: 'POST_cart_items' },
    }
  );
}

export function createOrder(token) {
  return http.post(`${BASE_URL}/orders`, null, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    tags: { endpoint: 'POST_orders' },
  });
  
}
export function listOrders(token) {
  return http.get(`${BASE_URL}/orders`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    tags: { endpoint: 'GET_orders' },
  });
}