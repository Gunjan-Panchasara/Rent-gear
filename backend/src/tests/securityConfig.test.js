'use strict';

const { spawnSync } = require('child_process');
const path = require('path');

const backendRoot = path.resolve(__dirname, '../..');

function runNode(args, env) {
  return spawnSync(process.execPath, args, {
    cwd: backendRoot,
    env: { ...process.env, ...env },
    encoding: 'utf8',
  });
}

describe('security-sensitive startup configuration', () => {
  test.each(['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'])(
    'rejects a missing %s instead of using a fallback',
    (secretName) => {
      const result = runNode(
        ['-e', "require('./src/utils/tokenUtils')"],
        {
          NODE_ENV: 'test',
          JWT_ACCESS_SECRET: secretName === 'JWT_ACCESS_SECRET' ? '' : 'test-only-access-secret',
          JWT_REFRESH_SECRET: secretName === 'JWT_REFRESH_SECRET' ? '' : 'test-only-refresh-secret',
        }
      );

      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain(`${secretName} must be configured`);
    }
  );

  test('refuses to run the seed script in production before connecting to MongoDB', () => {
    const result = runNode(['seed.js'], { NODE_ENV: 'production' });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('Refusing to run seed script in production');
    expect(result.stderr).not.toContain('Connected to MongoDB');
  });
});
