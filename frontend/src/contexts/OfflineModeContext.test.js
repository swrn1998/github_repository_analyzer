import React from 'react';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OfflineModeProvider, useOfflineMode } from './OfflineModeContext';

// helper component that exposes the context via UI
function TestConsumer() {
  const { isOffline, setOffline, toggleOffline } = useOfflineMode();
  return (
    <div>
      <span data-testid="status">{isOffline ? 'offline' : 'online'}</span>
      <button onClick={() => setOffline(true)}>Go Offline</button>
      <button onClick={() => setOffline(false)}>Go Online</button>
      <button onClick={toggleOffline}>Toggle</button>
    </div>
  );
}

function renderWithProvider() {
  return render(
    <OfflineModeProvider>
      <TestConsumer />
    </OfflineModeProvider>
  );
}

beforeEach(() => {
  sessionStorage.clear();
});

test('starts online by default when sessionStorage is empty', () => {
  renderWithProvider();
  expect(screen.getByTestId('status')).toHaveTextContent('online');
});

test('starts offline when sessionStorage has offlineMode=true', () => {
  sessionStorage.setItem('offlineMode', 'true');
  renderWithProvider();
  expect(screen.getByTestId('status')).toHaveTextContent('offline');
});

test('setOffline(true) switches to offline and updates sessionStorage', async () => {
  renderWithProvider();
  await userEvent.click(screen.getByText('Go Offline'));
  expect(screen.getByTestId('status')).toHaveTextContent('offline');
  expect(sessionStorage.getItem('offlineMode')).toBe('true');
});

test('setOffline(false) switches back to online', async () => {
  sessionStorage.setItem('offlineMode', 'true');
  renderWithProvider();
  await userEvent.click(screen.getByText('Go Online'));
  expect(screen.getByTestId('status')).toHaveTextContent('online');
  expect(sessionStorage.getItem('offlineMode')).toBe('false');
});

test('toggleOffline flips the state', async () => {
  renderWithProvider();
  expect(screen.getByTestId('status')).toHaveTextContent('online');
  await userEvent.click(screen.getByText('Toggle'));
  expect(screen.getByTestId('status')).toHaveTextContent('offline');
  await userEvent.click(screen.getByText('Toggle'));
  expect(screen.getByTestId('status')).toHaveTextContent('online');
});

test('useOfflineMode throws when used outside provider', () => {
  // suppress React error boundary console noise
  jest.spyOn(console, 'error').mockImplementation(() => {});
  expect(() => render(<TestConsumer />)).toThrow('useOfflineMode must be inside OfflineModeProvider');
  console.error.mockRestore();
});
