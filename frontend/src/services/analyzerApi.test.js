import { analyzeRepo, compareRepos, getTrends, getCacheStats, clearCache } from './analyzerApi';
import httpClient from './httpClient';

// mock the entire httpClient module so no real HTTP calls are made
jest.mock('./httpClient');

describe('analyzerApi', () => {

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('analyzeRepo', () => {
    test('calls GET /analyze with owner and repo params', async () => {
      httpClient.get.mockResolvedValue({ data: { owner: 'facebook', repo: 'react' } });

      const result = await analyzeRepo('facebook', 'react');

      expect(httpClient.get).toHaveBeenCalledWith('/analyze', {
        params: { owner: 'facebook', repo: 'react' },
      });
      expect(result.owner).toBe('facebook');
    });

    test('propagates error when request fails', async () => {
      httpClient.get.mockRejectedValue(new Error('Network error'));
      await expect(analyzeRepo('x', 'y')).rejects.toThrow('Network error');
    });
  });

  describe('compareRepos', () => {
    test('calls GET /compare with all four params', async () => {
      httpClient.get.mockResolvedValue({ data: { winner: 'facebook/react' } });

      const result = await compareRepos('facebook', 'react', 'vuejs', 'vue');

      expect(httpClient.get).toHaveBeenCalledWith('/compare', {
        params: { ownerA: 'facebook', repoA: 'react', ownerB: 'vuejs', repoB: 'vue' },
      });
      expect(result.winner).toBe('facebook/react');
    });
  });

  describe('getTrends', () => {
    test('calls GET /trends with owner and repo', async () => {
      httpClient.get.mockResolvedValue({ data: { snapshots: [] } });

      const result = await getTrends('torvalds', 'linux');

      expect(httpClient.get).toHaveBeenCalledWith('/trends', {
        params: { owner: 'torvalds', repo: 'linux' },
      });
      expect(result.snapshots).toEqual([]);
    });
  });

  describe('getCacheStats', () => {
    test('calls GET /cache/stats and returns data', async () => {
      httpClient.get.mockResolvedValue({ data: { totalEntries: 5 } });

      const result = await getCacheStats();

      expect(httpClient.get).toHaveBeenCalledWith('/cache/stats');
      expect(result.totalEntries).toBe(5);
    });
  });

  describe('clearCache', () => {
    test('calls DELETE /cache', async () => {
      httpClient.delete.mockResolvedValue({});

      await clearCache();

      expect(httpClient.delete).toHaveBeenCalledWith('/cache');
    });
  });
});
