package com.githubanalyzer.controller;

import com.githubanalyzer.controller.advice.GlobalExceptionHandler;
import com.githubanalyzer.domain.TrendsResponse;
import com.githubanalyzer.service.TrendsService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Collections;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(TrendsController.class)
@Import(GlobalExceptionHandler.class)
class TrendsControllerTest {

    @Autowired MockMvc mockMvc;
    @MockBean TrendsService trendsService;

    @Test
    void getTrends_returns200WithTrendsResponse() throws Exception {
        TrendsResponse response = TrendsResponse.builder()
                .owner("facebook").repo("react")
                .snapshots(Collections.emptyList())
                .message("No data yet")
                .build();
        when(trendsService.getTrends("facebook", "react")).thenReturn(response);

        mockMvc.perform(get("/api/trends")
                        .param("owner", "facebook")
                        .param("repo", "react"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.owner").value("facebook"))
                .andExpect(jsonPath("$.repo").value("react"));
    }

    @Test
    void getStats_returns200WithSnapshotCount() throws Exception {
        when(trendsService.getTotalSnapshotCount()).thenReturn(42);

        mockMvc.perform(get("/api/trends/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSnapshots").value(42));
    }

    @Test
    void clearAll_returns200WithConfirmationMessage() throws Exception {
        mockMvc.perform(delete("/api/trends"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("All trend data cleared successfully"));

        verify(trendsService).clearAll();
    }
}
