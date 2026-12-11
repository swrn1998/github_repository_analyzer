/**
 * Frontend Cache Service for Offline Mode
 * 
 * Stores analysis responses in localStorage for offline access.
 * Implements TTL (Time To Live) for cache expiration.
 */

const CACHE_PREFIX = 'gh_analyzer_cache_';
const CACHE_INDEX_KEY = 'gh_analyzer_cache_index';
const DEFAULT_TTL_MS = 60 * 60 * 1000; // 60 minutes
const MAX_CACHE_SIZE = 50; // Maximum number of cached repos

/**
 * Cache entry structure:
 * {
 *   data: AnalysisResponse,
 *   timestamp: number,
 *   ttl: number
 * }
 */

class CacheService {
  /**
   * Get cached analysis response
   * @param {string} key - Cache key (e.g., "facebook/react")
   * @returns {Object|null} - Cached data or null if not found/expired
   */
  get(key) {
    try {
      const cacheKey = this._getCacheKey(key);
      const rawEntry = localStorage.getItem(cacheKey);
      
      if (!rawEntry) {
        return null;
      }
      
      const entry = JSON.parse(rawEntry);
      const now = Date.now();
      const age = now - entry.timestamp;
      
      // Check if expired
      if (age > entry.ttl) {
        console.log(`[Cache] Entry expired: ${key} (age: ${Math.round(age / 1000)}s)`);
        this.evict(key);
        return null;
      }
      
      console.log(`[Cache] HIT: ${key} (age: ${Math.round(age / 1000)}s)`);
      return {
        ...entry.data,
        _cacheMetadata: {
          cached: true,
          cachedAt: new Date(entry.timestamp),
          ageSeconds: Math.round(age / 1000)
        }
      };
    } catch (error) {
      console.error('[Cache] Error reading from cache:', error);
      return null;
    }
  }
  
  /**
   * Store analysis response in cache
   * @param {string} key - Cache key (e.g., "facebook/react")
   * @param {Object} data - Analysis response data
   * @param {number} ttl - Time to live in milliseconds (default: 60 min)
   */
  set(key, data, ttl = DEFAULT_TTL_MS) {
    try {
      // Enforce cache size limit
      this._enforceSizeLimit();
      
      const entry = {
        data,
        timestamp: Date.now(),
        ttl
      };
      
      const cacheKey = this._getCacheKey(key);
      localStorage.setItem(cacheKey, JSON.stringify(entry));
      
      // Update index
      this._addToIndex(key);
      
      console.log(`[Cache] SET: ${key} (TTL: ${Math.round(ttl / 1000)}s)`);
    } catch (error) {
      console.error('[Cache] Error writing to cache:', error);
      
      // If quota exceeded, clear old entries and retry
      if (error.name === 'QuotaExceededError') {
        console.warn('[Cache] Quota exceeded, clearing old entries...');
        this.evictOldest();
        this.set(key, data, ttl); // Retry
      }
    }
  }
  
  /**
   * Remove specific entry from cache
   * @param {string} key - Cache key to evict
   */
  evict(key) {
    try {
      const cacheKey = this._getCacheKey(key);
      localStorage.removeItem(cacheKey);
      this._removeFromIndex(key);
      console.log(`[Cache] EVICT: ${key}`);
    } catch (error) {
      console.error('[Cache] Error evicting from cache:', error);
    }
  }
  
  /**
   * Clear all cached data
   */
  clear() {
    try {
      const index = this._getIndex();
      index.forEach(key => {
        const cacheKey = this._getCacheKey(key);
        localStorage.removeItem(cacheKey);
      });
      localStorage.removeItem(CACHE_INDEX_KEY);
      console.log('[Cache] CLEAR: All entries removed');
    } catch (error) {
      console.error('[Cache] Error clearing cache:', error);
    }
  }
  
  /**
   * Evict all expired entries
   * @returns {number} Number of entries evicted
   */
  evictExpired() {
    try {
      const index = this._getIndex();
      let evicted = 0;
      
      index.forEach(key => {
        const cacheKey = this._getCacheKey(key);
        const rawEntry = localStorage.getItem(cacheKey);
        
        if (!rawEntry) {
          this._removeFromIndex(key);
          evicted++;
          return;
        }
        
        const entry = JSON.parse(rawEntry);
        const age = Date.now() - entry.timestamp;
        
        if (age > entry.ttl) {
          this.evict(key);
          evicted++;
        }
      });
      
      if (evicted > 0) {
        console.log(`[Cache] Evicted ${evicted} expired entries`);
      }
      
      return evicted;
    } catch (error) {
      console.error('[Cache] Error evicting expired entries:', error);
      return 0;
    }
  }
  
  /**
   * Evict oldest entries to make room
   * @param {number} count - Number of entries to evict (default: 10)
   */
  evictOldest(count = 10) {
    try {
      const index = this._getIndex();
      const entries = [];
      
      // Collect all entries with timestamps
      index.forEach(key => {
        const cacheKey = this._getCacheKey(key);
        const rawEntry = localStorage.getItem(cacheKey);
        
        if (rawEntry) {
          const entry = JSON.parse(rawEntry);
          entries.push({ key, timestamp: entry.timestamp });
        }
      });
      
      // Sort by timestamp (oldest first)
      entries.sort((a, b) => a.timestamp - b.timestamp);
      
      // Evict oldest entries
      const toEvict = entries.slice(0, count);
      toEvict.forEach(item => this.evict(item.key));
      
      console.log(`[Cache] Evicted ${toEvict.length} oldest entries`);
    } catch (error) {
      console.error('[Cache] Error evicting oldest entries:', error);
    }
  }
  
  /**
   * Get cache statistics
   * @returns {Object} Cache stats
   */
  getStats() {
    try {
      const index = this._getIndex();
      const stats = {
        totalEntries: index.length,
        freshEntries: 0,
        expiredEntries: 0,
        totalSizeBytes: 0,
        oldestEntry: null,
        newestEntry: null
      };
      
      let oldestTimestamp = Infinity;
      let newestTimestamp = 0;
      
      index.forEach(key => {
        const cacheKey = this._getCacheKey(key);
        const rawEntry = localStorage.getItem(cacheKey);
        
        if (!rawEntry) return;
        
        const entry = JSON.parse(rawEntry);
        const age = Date.now() - entry.timestamp;
        
        stats.totalSizeBytes += rawEntry.length;
        
        if (age > entry.ttl) {
          stats.expiredEntries++;
        } else {
          stats.freshEntries++;
        }
        
        if (entry.timestamp < oldestTimestamp) {
          oldestTimestamp = entry.timestamp;
          stats.oldestEntry = { key, timestamp: entry.timestamp };
        }
        
        if (entry.timestamp > newestTimestamp) {
          newestTimestamp = entry.timestamp;
          stats.newestEntry = { key, timestamp: entry.timestamp };
        }
      });
      
      return stats;
    } catch (error) {
      console.error('[Cache] Error getting stats:', error);
      return null;
    }
  }
  
  /**
   * List all cached keys
   * @returns {Array<string>} Array of cache keys
   */
  listKeys() {
    return this._getIndex();
  }
  
  // ========== Private Methods ==========
  
  _getCacheKey(key) {
    return `${CACHE_PREFIX}${key}`;
  }
  
  _getIndex() {
    try {
      const rawIndex = localStorage.getItem(CACHE_INDEX_KEY);
      return rawIndex ? JSON.parse(rawIndex) : [];
    } catch (error) {
      console.error('[Cache] Error reading index:', error);
      return [];
    }
  }
  
  _addToIndex(key) {
    try {
      const index = this._getIndex();
      if (!index.includes(key)) {
        index.push(key);
        localStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(index));
      }
    } catch (error) {
      console.error('[Cache] Error updating index:', error);
    }
  }
  
  _removeFromIndex(key) {
    try {
      const index = this._getIndex();
      const filtered = index.filter(k => k !== key);
      localStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error('[Cache] Error removing from index:', error);
    }
  }
  
  _enforceSizeLimit() {
    const index = this._getIndex();
    if (index.length >= MAX_CACHE_SIZE) {
      console.warn(`[Cache] Size limit reached (${MAX_CACHE_SIZE}), evicting oldest...`);
      this.evictOldest(5); // Evict 5 oldest entries
    }
  }
}

// Export singleton instance
const cacheService = new CacheService();

export default cacheService;

// Auto-evict expired entries on load
cacheService.evictExpired();
