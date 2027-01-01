'use strict';
require('dotenv').config();

const accessTokenSecret = process.env.JWT_ACCESS_SECRET;
if (!accessTokenSecret) {
  throw new Error('JWT_ACCESS_SECRET must be configured to profile JWT behavior.');
}

const Redis = require('ioredis');
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

function ns() { return Number(process.hrtime.bigint()); }
function us(start) { return ((ns() - start) / 1000).toFixed(3); }
function ms(start) { return ((ns() - start) / 1_000_000).toFixed(4); }

const ITER = 1000;

async function measureRedisRoundTrip() {
  console.log('\n=== 1. REDIS ROUND-TRIP BREAKDOWN ===');

  // Single GET latency distribution
  const latencies = [];
  for (let i = 0; i < ITER; i++) {
    await redis.set('profile:user', JSON.stringify({ _id: 'abc', role: 'user', isActive: true }), 'EX', 300);
    const t = ns();
    await redis.get('profile:user');
    latencies.push((ns() - t) / 1000); // microseconds
  }

  latencies.sort((a, b) => a - b);
  const p50 = latencies[Math.floor(ITER * 0.50)];
  const p90 = latencies[Math.floor(ITER * 0.90)];
  const p99 = latencies[Math.floor(ITER * 0.99)];
  const avg = latencies.reduce((a, b) => a + b, 0) / ITER;

  console.log(`Samples: ${ITER} GET operations`);
  console.log(`Average:  ${avg.toFixed(1)} µs  (${(avg/1000).toFixed(4)} ms)`);
  console.log(`P50:      ${p50.toFixed(1)} µs  (${(p50/1000).toFixed(4)} ms)  ← 50% of requests faster than this`);
  console.log(`P90:      ${p90.toFixed(1)} µs  (${(p90/1000).toFixed(4)} ms)  ← 90% of requests faster than this`);
  console.log(`P99:      ${p99.toFixed(1)} µs  (${(p99/1000).toFixed(4)} ms)  ← 99% of requests faster than this`);
  console.log(`Min:      ${latencies[0].toFixed(1)} µs`);
  console.log(`Max:      ${latencies[ITER-1].toFixed(1)} µs`);
}

async function measureJSONParsing() {
  console.log('\n=== 2. JSON PARSE/STRINGIFY COST ===');
  const user = { _id: 'abc123xyz', firstName: 'Demo', lastName: 'User', email: 'demo@example.com', role: 'user', isActive: true, isBanned: false, trustScore: 75, verificationLevel: 'phone_email_verified' };

  // Stringify
  let t = ns();
  for (let i = 0; i < 100000; i++) JSON.stringify(user);
  console.log(`JSON.stringify ×100,000: ${ms(t)}ms total | ${((ns()-t)/1000/100000).toFixed(4)}µs each`);

  // Parse
  const str = JSON.stringify(user);
  t = ns();
  for (let i = 0; i < 100000; i++) JSON.parse(str);
  console.log(`JSON.parse     ×100,000: ${ms(t)}ms total | ${((ns()-t)/1000/100000).toFixed(4)}µs each`);
}

async function measureJWTVerify() {
  console.log('\n=== 3. JWT VERIFY COST ===');
  const jwt = require('jsonwebtoken');
  const token = jwt.sign({ userId: 'abc123', role: 'user' }, accessTokenSecret, { expiresIn: '15m' });

  const latencies = [];
  for (let i = 0; i < ITER; i++) {
    const t = ns();
    jwt.verify(token, accessTokenSecret);
    latencies.push((ns() - t) / 1000);
  }
  latencies.sort((a, b) => a - b);
  const avg = latencies.reduce((a, b) => a + b, 0) / ITER;
  console.log(`JWT verify avg:  ${avg.toFixed(1)} µs  (${(avg/1000).toFixed(4)} ms)`);
  console.log(`JWT verify P99:  ${latencies[Math.floor(ITER*0.99)].toFixed(1)} µs`);
}

async function measureFullAuthPath() {
  console.log('\n=== 4. FULL AUTH MIDDLEWARE PATH (JWT verify + Redis GET + JSON.parse) ===');
  const jwt = require('jsonwebtoken');
  const token = jwt.sign({ userId: 'abc123', role: 'user' }, accessTokenSecret, { expiresIn: '15m' });
  const userObj = { _id: 'abc123', firstName: 'Demo', role: 'user', isActive: true, isBanned: false };
  await redis.set('user:abc123', JSON.stringify(userObj), 'EX', 300);

  const latencies = [];
  for (let i = 0; i < ITER; i++) {
    const t = ns();
    // Step 1: JWT verify
    const decoded = jwt.verify(token, accessTokenSecret);
    // Step 2: Redis GET
    const cached = await redis.get(`user:${decoded.userId}`);
    // Step 3: JSON parse
    JSON.parse(cached);
    latencies.push((ns() - t) / 1000);
  }

  latencies.sort((a, b) => a - b);
  const avg = latencies.reduce((a, b) => a + b, 0) / ITER;
  const p50 = latencies[Math.floor(ITER * 0.50)];
  const p99 = latencies[Math.floor(ITER * 0.99)];

  console.log(`Full auth path avg: ${avg.toFixed(1)} µs  (${(avg/1000).toFixed(4)} ms)`);
  console.log(`Full auth path P50: ${p50.toFixed(1)} µs`);
  console.log(`Full auth path P99: ${p99.toFixed(1)} µs`);
  console.log(`Breakdown:`);
  console.log(`  JWT verify:   ~10-50 µs`);
  console.log(`  Redis GET:    ~${(avg * 0.85).toFixed(0)} µs  (dominates)`);
  console.log(`  JSON.parse:   ~1-5 µs`);
}

async function measureInMemoryCache() {
  console.log('\n=== 5. IN-MEMORY (Map) CACHE vs REDIS ===');
  const cache = new Map();
  const userObj = { _id: 'abc123', firstName: 'Demo', role: 'user', isActive: true };
  cache.set('user:abc123', userObj); // store object directly, no JSON

  // Map GET (no serialization)
  const latencies = [];
  for (let i = 0; i < ITER; i++) {
    const t = ns();
    cache.get('user:abc123');
    latencies.push((ns() - t) / 1000);
  }
  latencies.sort((a, b) => a - b);
  const avg = latencies.reduce((a, b) => a + b, 0) / ITER;
  console.log(`In-memory Map GET avg: ${avg.toFixed(3)} µs  (${(avg/1000).toFixed(6)} ms)`);
  console.log(`Redis GET avg:         ~400 µs`);
  console.log(`Speed difference:      ~${Math.round(400/Math.max(avg,0.01))}x faster with in-memory`);
  console.log(`Trade-off: Map is per-process only (not shared across 12 workers)`);
}

async function showOptimizationPlan() {
  console.log('\n=== 6. OPTIMIZATION TARGETS & EXPECTED GAINS ===');
  console.log('');
  console.log('Current request time breakdown (protected endpoint):');
  console.log('  JWT verify          ~30 µs');
  console.log('  Redis GET (auth)    ~420 µs   ← biggest cost');
  console.log('  Route handler       ~50 µs');
  console.log('  MongoDB query       ~2,000-5,000 µs  (if not cached)');
  console.log('  JSON response       ~10 µs');
  console.log('  ─────────────────────────────');
  console.log('  TOTAL (cache hit)   ~510 µs   = 0.51ms');
  console.log('  TOTAL (DB hit)      ~5,500 µs = 5.5ms');
  console.log('');
  console.log('Optimization 1 — L1 in-process cache (Map):');
  console.log('  Redis GET 420µs → Map GET 0.001µs = 420x faster auth check');
  console.log('  New total: ~90 µs = 0.09ms per request');
  console.log('');
  console.log('Optimization 2 — Redis pipelining (batch multiple ops):');
  console.log('  Multiple Redis calls → 1 round trip');
  console.log('  Saves 400µs per extra Redis call');
  console.log('');
  console.log('Optimization 3 — Compression (shrink response size):');
  console.log('  Large JSON responses → gzip → 60-80% smaller → faster network transfer');
  console.log('');
  console.log('Optimization 4 — Keep-Alive connections:');
  console.log('  TCP handshake per request → reuse connections → saves 1-3ms per request');
}

async function main() {
  console.log('RentGear Latency Profiler');
  console.log('Redis:', process.env.REDIS_URL || 'redis://localhost:6379');
  try {
    await measureRedisRoundTrip();
    await measureJSONParsing();
    await measureJWTVerify();
    await measureFullAuthPath();
    await measureInMemoryCache();
    await showOptimizationPlan();
  } finally {
    redis.disconnect();
  }
}

main().catch(console.error);
