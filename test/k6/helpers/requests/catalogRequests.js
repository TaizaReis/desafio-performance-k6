import http from 'k6/http';
import { BASE_URL } from '../config.js';

export function listProducts(page = 1, limit = 10) {
  return http.get(`${BASE_URL}/products?page=${page}&limit=${limit}`, {
    tags: { endpoint: 'GET_products' },
  });
}

export function searchProducts(queryObj) {
  const params = [`q=${encodeURIComponent(queryObj.q)}`];
  if (queryObj.category) params.push(`category=${encodeURIComponent(queryObj.category)}`);
  if (queryObj.minPrice) params.push(`minPrice=${queryObj.minPrice}`);
  if (queryObj.maxPrice) params.push(`maxPrice=${queryObj.maxPrice}`);

  return http.get(`${BASE_URL}/search/products?${params.join('&')}`, {
    tags: { endpoint: 'GET_search_products' },
  });
}

export function getProductStock(productId) {
  return http.get(`${BASE_URL}/products/${productId}/stock`, {
    tags: { endpoint: 'GET_product_stock' },
  });
}