import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AnalysisProvider, useAnalysis } from './AnalysisContext';
import * as analyzerApi from '../services/analyzerApi';

jest.mock('../services/analyzerApi');

const mockResult = { owner: 'facebook', repo: 'react', healthScore: { score: 88, grade: 'B' } };

function TestConsumer() {
  const { result, status, error, analyze, clearResult } = useAnalysis();
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="owner">{result?.owner ?? 'none'}</span>
      <span data-testid="error">{error?.message ?? 'none'}</span>
      <button onClick={() => analyze('facebook', 'react')}>Analyze</button>
      <button onClick={clearResult}>Clear</button>
    </div>
  );
}

function renderWithProvider() {
  return render(
    <AnalysisProvider>
      <TestConsumer />
    </AnalysisProvider>
  );
}

test('starts in idle state with no result', () => {
  renderWithProvider();
  expect(screen.getByTestId('status')).toHaveTextContent('idle');
  expect(screen.getByTestId('owner')).toHaveTextContent('none');
});

test('sets status to success and stores result on successful analyze', async () => {
  analyzerApi.analyzeRepo.mockResolvedValue(mockResult);
  renderWithProvider();

  await userEvent.click(screen.getByText('Analyze'));

  await waitFor(() => {
    expect(screen.getByTestId('status')).toHaveTextContent('success');
    expect(screen.getByTestId('owner')).toHaveTextContent('facebook');
  });
});

test('sets status to error and stores error message on failure', async () => {
  analyzerApi.analyzeRepo.mockRejectedValue({ message: 'Repo not found' });
  renderWithProvider();

  await userEvent.click(screen.getByText('Analyze'));

  await waitFor(() => {
    expect(screen.getByTestId('status')).toHaveTextContent('error');
    expect(screen.getByTestId('error')).toHaveTextContent('Repo not found');
  });
});

test('clearResult resets state back to idle', async () => {
  analyzerApi.analyzeRepo.mockResolvedValue(mockResult);
  renderWithProvider();

  await userEvent.click(screen.getByText('Analyze'));
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('success'));

  await userEvent.click(screen.getByText('Clear'));

  expect(screen.getByTestId('status')).toHaveTextContent('idle');
  expect(screen.getByTestId('owner')).toHaveTextContent('none');
});

test('useAnalysis throws when used outside provider', () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  expect(() => render(<TestConsumer />)).toThrow('useAnalysis must be inside AnalysisProvider');
  console.error.mockRestore();
});
