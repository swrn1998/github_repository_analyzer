import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { OfflineModeProvider } from '../contexts/OfflineModeContext';
import ComparePage from './ComparePage';
import * as analyzerApi from '../services/analyzerApi';

jest.mock('../services/analyzerApi');

jest.mock('recharts', () => ({
  ResponsiveContainer: ({ children }) => <div>{children}</div>,
  RadarChart: ({ children }) => <div>{children}</div>,
  PolarGrid: () => null,
  PolarAngleAxis: () => null,
  Radar: () => null,
  Tooltip: () => null,
  PieChart: ({ children }) => <div>{children}</div>,
  Pie: () => null,
  Cell: () => null,
  Legend: () => null,
}));

function buildRepo(owner, repo, score) {
  return {
    owner, repo, source: 'LIVE', cachedAt: null, notice: null,
    stats: {
      stars: 1000, forks: 100, watchers: 50, openIssues: 5,
      defaultBranch: 'main', description: 'desc', license: 'MIT',
      hasWiki: false, hasTopics: false,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: new Date().toISOString(),
      pushedAt: new Date().toISOString(),
    },
    healthScore: { score, grade: 'B', breakdown: { commitActivityScore: 20, issueRatioScore: 20, communityScore: 20, documentationScore: score - 60 } },
    alerts: [],
    languages: { primaryLanguage: 'JavaScript', rawBytes: {}, percentages: {} },
    contributorActivity: { totalContributors: 10, totalCommitsLast52Weeks: 100, lastCommitDate: new Date().toISOString(), topContributors: [] },
    _links: {},
  };
}

function renderPage() {
  return render(
    <MemoryRouter>
      <OfflineModeProvider>
        <ComparePage />
      </OfflineModeProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  sessionStorage.clear();
});

test('renders page title', () => {
  renderPage();
  // use heading role to avoid matching the button which also says 'Compare Repositories'
  expect(screen.getByRole('heading', { name: 'Compare Repositories' })).toBeInTheDocument();
});

test('renders two repo input sections', () => {
  renderPage();
  expect(screen.getByText('Repository A')).toBeInTheDocument();
  expect(screen.getByText('Repository B')).toBeInTheDocument();
});

test('Compare button is disabled when no repos set', () => {
  renderPage();
  expect(screen.getByRole('button', { name: /Compare Repositories/i })).toBeDisabled();
});

test('Compare button is disabled when only one repo is set', async () => {
  renderPage();
  // set only repo A
  const inputA = screen.getByPlaceholderText('e.g. facebook/react');
  await userEvent.type(inputA, 'facebook/react');
  await userEvent.keyboard('{Enter}');

  // button should still be disabled since repo B is not set
  expect(screen.getByRole('button', { name: /Compare Repositories/i })).toBeDisabled();
});

// Helper: sets both repo inputs and enables the Compare button
async function setReposAndCompare(mockFn) {
  // Type in repo A input and trigger the Set callback
  const inputA = screen.getByPlaceholderText('e.g. facebook/react');
  await userEvent.type(inputA, 'facebook/react');
  // press Enter to trigger SearchBar's onAnalyze (which sets inputA state in ComparePage)
  await userEvent.keyboard('{Enter}');

  const inputB = screen.getByPlaceholderText('e.g. vuejs/vue');
  await userEvent.type(inputB, 'vuejs/vue');
  await userEvent.keyboard('{Enter}');

  // Now the Compare button should be enabled
  await waitFor(() => {
    expect(screen.getByRole('button', { name: /Compare Repositories/i })).not.toBeDisabled();
  });

  await userEvent.click(screen.getByRole('button', { name: /Compare Repositories/i }));
}

test('shows winner banner after successful comparison', async () => {
  analyzerApi.analyzeRepo
    .mockResolvedValueOnce(buildRepo('facebook', 'react', 88))
    .mockResolvedValueOnce(buildRepo('vuejs', 'vue', 72));

  renderPage();
  await setReposAndCompare();

  await waitFor(() => {
    expect(screen.getByText(/Winner:/i)).toBeInTheDocument();
  }, { timeout: 5000 });
});

test('shows error message when API call fails', async () => {
  analyzerApi.analyzeRepo.mockRejectedValue(new Error('GitHub is down'));

  renderPage();
  await setReposAndCompare();

  await waitFor(() => {
    expect(screen.getByRole('alert')).toHaveTextContent('GitHub is down');
  });
});
