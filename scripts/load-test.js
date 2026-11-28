import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 50 },
    { duration: '1m', target: 100 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:4000/v1';

export default function () {
  const res = http.get(`${BASE_URL}/products?limit=20`);
  check(res, {
    'status is 200': (r) => r.status === 200,
  });
  sleep(1);
}
