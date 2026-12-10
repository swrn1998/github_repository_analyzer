import React from 'react';
import { render, screen } from '@testing-library/react';
import AlertCard from './AlertCard';

const warningAlert = {
  type: 'INACTIVE_REPO',
  message: 'Repository appears inactive',
  severity: 'WARNING',
};

const criticalAlert = {
  type: 'SECURITY_VULNERABILITIES',
  message: 'Security vulnerabilities detected - Review dependencies',
  severity: 'CRITICAL',
};

test('renders the alert message', () => {
  render(<AlertCard alert={warningAlert} />);
  expect(screen.getByText('Repository appears inactive')).toBeInTheDocument();
});

test('renders severity and type in meta line', () => {
  render(<AlertCard alert={warningAlert} />);
  expect(screen.getByText(/WARNING/)).toBeInTheDocument();
  expect(screen.getByText(/INACTIVE REPO/)).toBeInTheDocument();
});

test('has role=alert for accessibility', () => {
  render(<AlertCard alert={warningAlert} />);
  expect(screen.getByRole('alert')).toBeInTheDocument();
});

test('shows sleep emoji for INACTIVE_REPO', () => {
  render(<AlertCard alert={warningAlert} />);
  expect(screen.getByRole('alert')).toHaveTextContent('💤');
});

test('shows lock emoji for SECURITY_VULNERABILITIES', () => {
  render(<AlertCard alert={criticalAlert} />);
  expect(screen.getByRole('alert')).toHaveTextContent('🔒');
});

test('shows clipboard emoji for HIGH_ISSUE_BACKLOG', () => {
  render(<AlertCard alert={{ type: 'HIGH_ISSUE_BACKLOG', message: 'High issues', severity: 'WARNING' }} />);
  expect(screen.getByRole('alert')).toHaveTextContent('📋');
});

test('shows flask emoji for NO_TESTS', () => {
  render(<AlertCard alert={{ type: 'NO_TESTS', message: 'No tests found', severity: 'WARNING' }} />);
  expect(screen.getByRole('alert')).toHaveTextContent('🧪');
});

test('falls back to warning emoji for unknown alert type', () => {
  render(<AlertCard alert={{ type: 'UNKNOWN_TYPE', message: 'Something', severity: 'INFO' }} />);
  expect(screen.getByRole('alert')).toHaveTextContent('⚠️');
});
