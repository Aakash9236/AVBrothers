import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('AV Brand API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  }, 30000);

  afterAll(async () => {
    if (app) await app.close();
  }, 15000);

  it('GET /v1/health & /v1/health/live & /v1/health/ready return 200', async () => {
    const [h, live, ready] = await Promise.all([
      request(app.getHttpServer()).get('/v1/health'),
      request(app.getHttpServer()).get('/v1/health/live'),
      request(app.getHttpServer()).get('/v1/health/ready'),
    ]);
    expect(h.status).toBe(200);
    expect(live.status).toBe(200);
    expect(ready.status).toBe(200);
  });

  it('GET /v1/products returns active catalog', async () => {
    const res = await request(app.getHttpServer()).get('/v1/products');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data ?? res.body)).toBe(true);
  });

  it('GET /v1/categories returns category tree', async () => {
    const res = await request(app.getHttpServer()).get('/v1/categories');
    expect(res.status).toBe(200);
  });

  it('GET /v1/search/suggestions & /v1/shipping/serviceability return 200', async () => {
    const [searchRes, shipRes] = await Promise.all([
      request(app.getHttpServer()).get('/v1/search/suggestions?q=shirt'),
      request(app.getHttpServer()).get('/v1/shipping/serviceability?pincode=400050'),
    ]);
    expect(searchRes.status).toBe(200);
    expect(shipRes.status).toBe(200);
  });
});
