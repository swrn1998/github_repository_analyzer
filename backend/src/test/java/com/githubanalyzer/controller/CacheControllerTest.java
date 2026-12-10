package com.githubanalyzer.controller;

import com.githubanalyzer.controller.advice.GlobalExceptionHandler;
import com.githubanalyzer.service.cache.CacheService;
import com.githubanalyzer.service.cache.CacheStats;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(CacheController.class)
@Import(GlobalExceptionHandler.class)
class CacheControllerTest {

    @Autowired MockMvc mockMvc;
    @MockBean CacheService cacheService;

    @Test
    void getStats_returns200WithCacheStats() throws Exception {
        when(cacheService.getStats()).thenReturn(new CacheStats(5, 10, 3, 1));

        mockMvc.perform(get("/api/cache/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEntries").value(5))
                .andExpect(jsonPath("$.hits").value(10))
                .andExpect(jsonPath("$.misses").value(3));
    }

    @Test
    void clearCache_returns204AndCallsClear() throws Exception {
        mockMvc.perform(delete("/api/cache"))
                .andExpect(status().isNoContent());

        verify(cacheService).clear();
    }

    @Test
    void evictEntry_returns204AndCallsEvict() throws Exception {
        mockMvc.perform(delete("/api/cache/facebook/react"))
                .andExpect(status().isNoContent());

        verify(cacheService).evict("facebook:react");
    }

    @Test
    void getStats_hitRateIsIncludedInResponse() throws Exception {
        // 8 hits out of 10 total = 0.8 hit rate
        when(cacheService.getStats()).thenReturn(new CacheStats(2, 8, 2, 0));

        mockMvc.perform(get("/api/cache/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hitRate").value(0.8));
    }
}
