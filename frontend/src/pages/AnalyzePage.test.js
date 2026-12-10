import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AnalysisProvider } from '../contexts/AnalysisContext';
import { OfflineModeProvider } from '../contexts/OfflineModeContext';
import AnalyzePage from './AnalyzePage';
import * as analyzerApi from '../services/analyzerApi';

jest.mock('../services/analyzerApi');

// recharts needs a size to render, jsdom doesn't have layout engine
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

const mockAnalysisResult = {
  owner: 'facebook',
  repo: 'react',
  source: 'LIVE',
  cachedAt: null,
  notice: null,
  stats: {
    stars: 220000, forks: 45000, watchers: 6700, openIssues: 854,
    defaultBranch: 'main', description: 'The UI library',
    license: 'MIT', hasWiki: true, hasTopics: true,
    createdAt: '2013-05-29T00:00:00Z',
    updatedAt: new Date().toISOString(),
    pushedAt: new Date().toISOString(),
  },
  healthScore: { score: 88, grade: 'B', breakdown: { commitActivityScore: 25, issueRatioScore: 18, communityScore: 25, documentationScore: 20 } },
  alerts: [],
  languages: { primaryLanguage: 'JavaScript', rawBytes: { JavaScript: 8200000 }, percentages: { JavaScript: 100 } },
  contributorActivity: {
    totalContributors: 1623, totalCommitsLast52Weeks: 892,
    lastCommitDate: new Date().toISOString(), topContributors: [],
  },
  _links: { self: { href: '/api/analyze?owner=facebook&repo=react' } },
};

function renderPage() {
  return render(
    <MemoryRouter>
      <OfflineModeProvider>
        <AnalysisProvider>
          <AnalyzePage />
        </AnalysisProvider>
      </OfflineModeProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  sessionStorage.clear();
});

test('renders page title on load', () => {
  renderPage();
  expect(screen.getByText('Repository Analyzer')).toBeInTheDocument();
});

test('shows empty state prompt when idle', () => {
  renderPage();
  expect(screen.getByText(/Enter a repository above/i)).toBeInTheDocument();
});

test('shows example repos in idle state', () => {
  renderPage();
  expect(screen.getByText('facebook/react')).toBeInTheDocument();
  expect(screen.getByText('microsoft/vscode')).toBeInTheDocument();
});

test('shows loading state while analyzing', async () => {
  // mock a never-resolving promise so we stay in loading state
  analyzerApi.analyzeRepo.mockReturnValue(new Promise(() => {}));
  renderPage();

  await userEvent.type(screen.getByRole('textbox'), 'facebook/react');
  await userEvent.click(screen.getByRole('button', { name: /analyze/i }));

  expect(screen.getByText(/Analyzing repository/i)).toBeInTheDocument();
});

test('shows analysis results after successful fetch', async () => {
  analyzerApi.analyzeRepo.mockResolvedValue(mockAnalysisResult);
  renderPage();

  await userEvent.type(screen.getByRole('textbox'), 'facebook/react');
  await userEvent.click(screen.getByRole('button', { name: /analyze/i }));

  await waitFor(() => {
    expect(screen.getByText('facebook/react')).toBeInTheDocument();
  });
});

test('shows error message when API fails', async () => {
  analyzerApi.analyzeRepo.mockRejectedValue({ message: 'Repository not found', code: 'REPO_NOT_FOUND' });
  renderPage();

  await userEvent.type(screen.getByRole('textbox'), 'nobody/nothing');
  await userEvent.click(screen.getByRole('button', { name: /analyze/i }));

  await waitFor(() => {
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/Repository not found/)).toBeInTheDocument();
  });
});
