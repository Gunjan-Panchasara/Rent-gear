import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import ErrorBoundary from './ErrorBoundary';

// A component that throws on first render then recovers
let shouldThrow = true;
function BrokenComponent() {
  if (shouldThrow) throw new Error('Test error');
  return <div>Recovered</div>;
}

// Suppress console.error noise from intentional throws
beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  shouldThrow = true;
});
afterEach(() => {
  console.error.mockRestore();
});

test('renders fallback UI when a child throws', () => {
  render(
    <ErrorBoundary>
      <BrokenComponent />
    </ErrorBoundary>
  );
  expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /reload page/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /return home/i })).toBeInTheDocument();
});

test('resets error state when Try Again is clicked', () => {
  render(
    <ErrorBoundary>
      <BrokenComponent />
    </ErrorBoundary>
  );

  // Stop throwing so the reset renders children successfully
  shouldThrow = false;
  fireEvent.click(screen.getByRole('button', { name: /try again/i }));

  expect(screen.getByText('Recovered')).toBeInTheDocument();
});

test('renders children normally when no error occurs', () => {
  shouldThrow = false;
  render(
    <ErrorBoundary>
      <div>All good</div>
    </ErrorBoundary>
  );
  expect(screen.getByText('All good')).toBeInTheDocument();
});
