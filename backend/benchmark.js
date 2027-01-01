'use strict';
require('dotenv').config();

const Redis = require('ioredis');
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

const ITER = 10000;

function fmt(n) { return n.toLocaleString(); }

async function benchRedis() {
  console.log('\n=== 1. RAW REDIS SPEED ===');

  // Sequential SET
  let start = Date.now();
  for (let i = 0; i < ITER; i++) {
    await redis.set(`bench:${i}`, JSON.stringify({ id: i, name: 'user', role: 'user', email: 'demo@example.com' }), 'EX', 300);
  }
  let ms = Date.now() - start;
  console.log(`SET  ${fmt(ITER)} ops → ${ms}ms → ${fmt(Math.round(ITER / ms * 1000))} ops/sec  (avg ${(ms/ITER).toFixed(3)}ms each)`);

  // Sequential GET
  start = Date.now();
  for (let i = 0; i < ITER; i++) {
    await redis.get(`bench:${i % ITER}`);
  }
  ms = Date.now() - start;
  console.log(`GET  ${fmt(ITER)} ops → ${ms}ms → ${fmt(Math.round(ITER / ms * 1000))} ops/sec  (avg ${(ms/ITER).toFixed(3)}ms each)`);
}

async function benchUserCacheHit() {
  console.log('\n=== 2. USER CACHE HIT (simulates authenticateUser with Redis) ===');
  const fakeUser = JSON.stringify({ _id: 'abc123', firstName: 'Demo', role: 'user', isActive: true, isBanned: false });
  await redis.set('user:abc123', fakeUser, 'EX', 300);

  const start = Date.now();
  for (let i = 0; i < ITER; i++) {
    const cached = await redis.get('user:abc123');
    JSON.parse(cached); // simulate what authMiddleware does
  }
  const ms = Date.now() - start;
  console.log(`Cache HIT  ${fmt(ITER)} requests → ${ms}ms → ${fmt(Math.round(ITER / ms * 1000))} req/sec  (avg ${(ms/ITER).toFixed(3)}ms each)`);
  console.log(`→ This is how fast protected routes respond after first request`);
}

async function benchConcurrent() {
  console.log('\n=== 3. CONCURRENT REQUESTS (12 workers simulation) ===');
  const fakeUser = JSON.stringify({ _id: 'abc123', firstName: 'Demo', role: 'user' });
  await redis.set('user:abc123', fakeUser, 'EX', 300);

  // Simulate 12 workers each doing 1000 cache lookups concurrently
  const WORKERS = 12;
  const PER_WORKER = 1000;

  const start = Date.now();
  await Promise.all(
    Array.from({ length: WORKERS }, async () => {
      for (let i = 0; i < PER_WORKER; i++) {
        const v = await redis.get('user:abc123');
        JSON.parse(v);
      }
    })
  );
  const ms = Date.now() - start;
  const total = WORKERS * PER_WORKER;
  console.log(`${WORKERS} workers × ${PER_WORKER} requests = ${fmt(total)} total`);
  console.log(`Time: ${ms}ms → ${fmt(Math.round(total / ms * 1000))} req/sec`);
  console.log(`→ This simulates your cluster mode (12 cores) under real load`);
}

async function benchRateLimiter() {
  console.log('\n=== 4. RATE LIMITER SPEED (Redis counter increment) ===');
  const start = Date.now();
  for (let i = 0; i < ITER; i++) {
    await redis.incr('rl:bench:ip:127.0.0.1');
  }
  await redis.del('rl:bench:ip:127.0.0.1');
  const ms = Date.now() - start;
  console.log(`INCR ${fmt(ITER)} ops → ${ms}ms → ${fmt(Math.round(ITER / ms * 1000))} ops/sec`);
  console.log(`→ Each incoming request hits this once for rate limiting`);
}

async function summary() {
  console.log('\n=== CAPACITY NOTES ===');
  console.log('These microbenchmark results are environment-specific.');
  console.log('Use representative load tests before estimating production capacity.');
}

async function main() {
  console.log('RentGear API Benchmark');
  console.log('Redis:', process.env.REDIS_URL || 'redis://localhost:6379');
  try {
    await benchRedis();
    await benchUserCacheHit();
    await benchConcurrent();
    await benchRateLimiter();
    await summary();
  } finally {
    redis.disconnect();
  }
}

main().catch(console.error);
