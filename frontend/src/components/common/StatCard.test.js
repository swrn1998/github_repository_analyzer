import React from 'react';
import { render, screen } from '@testing-library/react';
import StatCard from './StatCard';

test('renders label and formatted value', () => {
  render(<StatCard label="Stars" value={45000} icon="⭐" />);
  expect(screen.getByText('Stars')).toBeInTheDocument();
  expect(screen.getByText('45K')).toBeInTheDocument();
});

test('renders icon', () => {
  render(<StatCard label="Forks" value={100} icon="🍴" />);
  expect(screen.getByText('🍴')).toBeInTheDocument();
});

test('renders subtitle when provided', () => {
  render(<StatCard label="Issues" value={5} icon="🐛" subtitle="Open issues" />);
  expect(screen.getByText('Open issues')).toBeInTheDocument();
});

test('does not render subtitle when not provided', () => {
  render(<StatCard label="Stars" value={100} icon="⭐" />);
  expect(screen.queryByText('Open issues')).not.toBeInTheDocument();
});

test('shows raw string value when formatValue is false', () => {
  render(<StatCard label="Branch" value="main" icon="🌿" formatValue={false} />);
  expect(screen.getByText('main')).toBeInTheDocument();
});

test('formats large numbers with M suffix', () => {
  render(<StatCard label="Big" value={2_000_000} icon="🚀" />);
  expect(screen.getByText('2.0M')).toBeInTheDocument();
});

test('shows plain number for small values', () => {
  render(<StatCard label="Watchers" value={5} icon="👁" />);
  expect(screen.getByText('5')).toBeInTheDocument();
});
