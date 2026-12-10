import React from 'react';
import { render, screen } from '@testing-library/react';
import DataSourceBanner from './DataSourceBanner';

test('renders LIVE label and description', () => {
  render(<DataSourceBanner source="LIVE" />);
  expect(screen.getByText('Live')).toBeInTheDocument();
  expect(screen.getByText(/Live data from GitHub API/)).toBeInTheDocument();
});

test('renders CACHE label', () => {
  render(<DataSourceBanner source="CACHE" />);
  expect(screen.getByText('Cached')).toBeInTheDocument();
});

test('renders STALE label', () => {
  render(<DataSourceBanner source="STALE" />);
  expect(screen.getByText('Stale')).toBeInTheDocument();
});

test('renders MOCK label as Demo Mode', () => {
  render(<DataSourceBanner source="MOCK" />);
  expect(screen.getByText('Demo Mode')).toBeInTheDocument();
});

test('shows cached time for CACHE source with cachedAt', () => {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  render(<DataSourceBanner source="CACHE" cachedAt={oneHourAgo} />);
  // the cacheTime span starts with "(cached "
  expect(screen.getByText(/\(cached/)).toBeInTheDocument();
});

test('shows cached time for STALE source', () => {
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  render(<DataSourceBanner source="STALE" cachedAt={twoHoursAgo} />);
  expect(screen.getByText(/\(cached/)).toBeInTheDocument();
});

test('does not show cache time for LIVE source even if cachedAt is provided', () => {
  render(<DataSourceBanner source="LIVE" cachedAt={new Date().toISOString()} />);
  expect(screen.queryByText(/\(cached/)).not.toBeInTheDocument();
});

test('renders notice when provided', () => {
  render(<DataSourceBanner source="MOCK" notice="Offline mode active" />);
  expect(screen.getByText('Offline mode active')).toBeInTheDocument();
});

test('does not render notice when not provided', () => {
  render(<DataSourceBanner source="LIVE" />);
  expect(screen.queryByText('Offline mode active')).not.toBeInTheDocument();
});

test('has role=status and aria-live for accessibility', () => {
  render(<DataSourceBanner source="LIVE" />);
  const banner = screen.getByRole('status');
  expect(banner).toBeInTheDocument();
  expect(banner).toHaveAttribute('aria-live', 'polite');
});
