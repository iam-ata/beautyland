import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '15s', target: 25 },
    { duration: '30s', target: 100 },
    { duration: '15s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<350'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.API_URL || 'http://127.0.0.1:8000/api/v1';

export default function () {
  const boot = http.get(`${BASE_URL}/storefront/bootstrap`);
  check(boot, { 'bootstrap 200/304': (r) => r.status === 200 || r.status === 304 });

  const catalog = http.get(`${BASE_URL}/products?category=skincare&pagination=cursor&limit=12`);
  check(catalog, { 'catalog 200': (r) => r.status === 200 });

  const quiz = http.post(
    `${BASE_URL}/quiz/recommend`,
    JSON.stringify({ skin_type: 'مختلط', concerns: ['آبرسان'], budget: 'balanced' }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(quiz, { 'quiz 200': (r) => r.status === 200 });

  sleep(0.2);
}
