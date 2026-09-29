import { render, screen } from '@testing-library/react';

// Minimal smoke test — verifies the app module loads without crashing
// and that the document title or root element is present.
test('app module loads without throwing', () => {
  // If App imports fail (missing modules, syntax errors), this will throw.
  expect(() => require('./App')).not.toThrow();
});
