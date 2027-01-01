import { defineConfig, loadEnv, transformWithOxc } from 'vite';
import react from '@vitejs/plugin-react';

const clientEnvironmentVariables = [
  'REACT_APP_API_URL',
  'REACT_APP_FIREBASE_API_KEY',
  'REACT_APP_FIREBASE_AUTH_DOMAIN',
  'REACT_APP_FIREBASE_PROJECT_ID',
  'REACT_APP_FIREBASE_STORAGE_BUCKET',
  'REACT_APP_FIREBASE_MESSAGING_SENDER_ID',
  'REACT_APP_FIREBASE_APP_ID',
  'REACT_APP_FIREBASE_VAPID_KEY',
];

const transformJsxInJs = {
  name: 'transform-jsx-in-js',
  enforce: 'pre',
  async transform(code, id) {
    if (!id.includes('/src/') || !id.endsWith('.js') || !code.includes('<')) {
      return null;
    }

    return transformWithOxc(code, id, {
      lang: 'jsx',
      jsx: { runtime: 'automatic' },
    });
  },
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const define = {
    'process.env.NODE_ENV': JSON.stringify(mode),
  };

  for (const name of clientEnvironmentVariables) {
    define[`process.env.${name}`] = JSON.stringify(env[name] || '');
  }

  return {
    plugins: [transformJsxInJs, react()],
    define,
    server: { port: 3000 },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/setupTests.js',
      restoreMocks: true,
    },
  };
});
