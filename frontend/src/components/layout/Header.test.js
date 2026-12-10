import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { OfflineModeProvider } from '../../contexts/OfflineModeContext';
import Header from './Header';

function renderHeader(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <OfflineModeProvider>
        <Header />
      </OfflineModeProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  sessionStorage.clear();
});

test('renders the app logo text', () => {
  renderHeader();
  expect(screen.getByText('GitHub Analyzer')).toBeInTheDocument();
});

test('renders all three nav links', () => {
  renderHeader();
  expect(screen.getByRole('link', { name: 'Analyze' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Compare' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Trends' })).toBeInTheDocument();
});

test('shows Online status by default', () => {
  renderHeader();
  expect(screen.getByText(/Online/)).toBeInTheDocument();
});

test('shows Offline status when sessionStorage is set', () => {
  sessionStorage.setItem('offlineMode', 'true');
  renderHeader();
  expect(screen.getByText(/Offline/)).toBeInTheDocument();
});

test('toggle button switches from online to offline', async () => {
  renderHeader();
  const toggle = screen.getByRole('switch', { name: /Toggle offline mode/i });
  expect(toggle).toHaveAttribute('aria-checked', 'false');
  await userEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-checked', 'true');
});

test('toggle button has correct aria-label', () => {
  renderHeader();
  expect(screen.getByRole('switch')).toHaveAttribute('aria-label', 'Toggle offline mode');
});

test('Analyze link points to /', () => {
  renderHeader();
  expect(screen.getByRole('link', { name: 'Analyze' })).toHaveAttribute('href', '/');
});

test('Compare link points to /compare', () => {
  renderHeader();
  expect(screen.getByRole('link', { name: 'Compare' })).toHaveAttribute('href', '/compare');
});

test('Trends link points to /trends', () => {
  renderHeader();
  expect(screen.getByRole('link', { name: 'Trends' })).toHaveAttribute('href', '/trends');
});
