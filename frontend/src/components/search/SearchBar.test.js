import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SearchBar from './SearchBar';

// CSS modules are auto-mocked by CRA's jest transform

function renderSearchBar(props = {}) {
  const onAnalyze = props.onAnalyze || jest.fn();
  return {
    onAnalyze,
    ...render(
      <SearchBar
        onAnalyze={onAnalyze}
        isLoading={props.isLoading ?? false}
        placeholder={props.placeholder}
        buttonText={props.buttonText}
        initialValue={props.initialValue}
      />
    ),
  };
}

test('renders input and Analyze button by default', () => {
  renderSearchBar();
  expect(screen.getByRole('textbox')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /analyze/i })).toBeInTheDocument();
});

test('shows custom placeholder when provided', () => {
  renderSearchBar({ placeholder: 'Type a repo here' });
  expect(screen.getByPlaceholderText('Type a repo here')).toBeInTheDocument();
});

test('shows custom button text', () => {
  renderSearchBar({ buttonText: 'Set' });
  expect(screen.getByRole('button', { name: 'Set' })).toBeInTheDocument();
});

test('calls onAnalyze with owner and repo for valid input', async () => {
  const { onAnalyze } = renderSearchBar();
  await userEvent.type(screen.getByRole('textbox'), 'facebook/react');
  await userEvent.click(screen.getByRole('button', { name: /analyze/i }));
  expect(onAnalyze).toHaveBeenCalledWith('facebook', 'react');
});

test('calls onAnalyze when Enter key is pressed', async () => {
  const { onAnalyze } = renderSearchBar();
  await userEvent.type(screen.getByRole('textbox'), 'microsoft/vscode{Enter}');
  expect(onAnalyze).toHaveBeenCalledWith('microsoft', 'vscode');
});

test('shows error message for invalid input format', async () => {
  renderSearchBar();
  await userEvent.type(screen.getByRole('textbox'), 'noslash');
  await userEvent.click(screen.getByRole('button', { name: /analyze/i }));
  expect(screen.getByRole('alert')).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('owner/repo');
});

test('does not call onAnalyze for invalid input', async () => {
  const { onAnalyze } = renderSearchBar();
  await userEvent.type(screen.getByRole('textbox'), 'invalid input');
  await userEvent.click(screen.getByRole('button', { name: /analyze/i }));
  expect(onAnalyze).not.toHaveBeenCalled();
});

test('button is disabled when isLoading is true', () => {
  renderSearchBar({ isLoading: true });
  expect(screen.getByRole('button')).toBeDisabled();
});

test('button shows Loading... text when isLoading', () => {
  renderSearchBar({ isLoading: true });
  expect(screen.getByRole('button')).toHaveTextContent('Loading...');
});

test('input is disabled when isLoading is true', () => {
  renderSearchBar({ isLoading: true });
  expect(screen.getByRole('textbox')).toBeDisabled();
});

test('pre-fills input with initialValue', () => {
  renderSearchBar({ initialValue: 'torvalds/linux' });
  expect(screen.getByRole('textbox')).toHaveValue('torvalds/linux');
});
