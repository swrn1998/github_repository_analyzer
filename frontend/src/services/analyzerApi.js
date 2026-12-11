import httpClient from './httpClient';
import cacheService from './cacheService';

/**
 * Check if offline mode is enabled
 */
function isOfflineMode() {
  return localStorage.getItem('offlineMode') === 'true';
}

/**
 * Generate cache key for API requests
 */
function getCacheKey(endpoint, params) {
  const paramStr = params ? JSON.stringify(params) : '';
  return `api_${endpoint}_${paramStr}`;
}

/**
 * Analyze a GitHub repository
 * In offline mode, returns cached data if available
 */
export async function analyzeRepo(owner, repo) {
  const cacheKey = getCacheKey('analyze', { owner, repo });
  
  // Pre-flight offline check
  if (isOfflineMode()) {
    const cached = cacheService.get(cacheKey);
    if (cached) {
      console.debug(`[Offline Mode] Serving cached data for ${owner}/${repo}`);
      return cached;
    }
    throw {
      code: 'OFFLINE_NO_CACHE',
      message: `No cached data available for ${owner}/${repo}. Please connect to the internet and analyze this repository first.`,
      timestamp: new Date().toISOString(),
      status: 0,
    };
  }
  
  // Online mode: fetch from backend and cache
  const response = await httpClient.get('/analyze', { params: { owner, repo } });
  cacheService.set(cacheKey, response.data);
  return response.data;
}

/**
 * Compare two GitHub repositories
 * In offline mode, returns cached data if available
 */
export async function compareRepos(ownerA, repoA, ownerB, repoB) {
  const cacheKey = getCacheKey('compare', { ownerA, repoA, ownerB, repoB });
  
  // Pre-flight offline check
  if (isOfflineMode()) {
    const cached = cacheService.get(cacheKey);
    if (cached) {
      console.debug(`[Offline Mode] Serving cached comparison for ${ownerA}/${repoA} vs ${ownerB}/${repoB}`);
      return cached;
    }
    throw {
      code: 'OFFLINE_NO_CACHE',
      message: `No cached comparison available. Please connect to the internet and compare these repositories first.`,
      timestamp: new Date().toISOString(),
      status: 0,
    };
  }
  
  // Online mode: fetch from backend and cache
  const response = await httpClient.get('/compare', {
    params: { ownerA, repoA, ownerB, repoB },
  });
  cacheService.set(cacheKey, response.data);
  return response.data;
}

/**
 * Get repository trends
 * In offline mode, returns cached data if available
 */
export async function getTrends(owner, repo) {
  const cacheKey = getCacheKey('trends', { owner, repo });
  
  // Pre-flight offline check
  if (isOfflineMode()) {
    const cached = cacheService.get(cacheKey);
    if (cached) {
      console.debug(`[Offline Mode] Serving cached trends for ${owner}/${repo}`);
      return cached;
    }
    throw {
      code: 'OFFLINE_NO_CACHE',
      message: `No cached trends available for ${owner}/${repo}. Please connect to the internet and fetch trends first.`,
      timestamp: new Date().toISOString(),
      status: 0,
    };
  }
  
  // Online mode: fetch from backend and cache
  const response = await httpClient.get('/trends', { params: { owner, repo } });
  cacheService.set(cacheKey, response.data);
  return response.data;
}

/**
 * Get cache statistics from backend
 * Not available in offline mode
 */
export async function getCacheStats() {
  if (isOfflineMode()) {
    // Return frontend cache stats instead of backend cache stats
    const stats = cacheService.getStats();
    return {
      size: stats.size,
      hitRate: stats.hits / (stats.hits + stats.misses) || 0,
      message: 'Frontend cache statistics (offline mode)',
      offline: true,
    };
  }
  
  const response = await httpClient.get('/cache/stats');
  return response.data;
}

/**
 * Clear backend cache
 * In offline mode, clears frontend cache instead
 */
export async function clearCache() {
  if (isOfflineMode()) {
    cacheService.clear();
    console.debug('[Offline Mode] Frontend cache cleared');
    return;
  }
  
  await httpClient.delete('/cache');
  // Also clear frontend cache when clearing backend
  cacheService.clear();
}
