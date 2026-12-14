import http from 'k6/http';
import { BASE_URL } from '../config.js';

export function registerUser(userPayload) {
  return http.post(`${BASE_URL}/auth/register`, JSON.stringify(userPayload), {
    headers: { 'Content-Type': 'application/json' },
    tags: { endpoint: 'POST_auth_register' },
  });
}

export function loginUser(email, password) {
  return http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify({ email, password }),
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { endpoint: 'POST_auth_login' },
    }
  );
}