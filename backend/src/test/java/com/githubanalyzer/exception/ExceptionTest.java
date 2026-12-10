package com.githubanalyzer.exception;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

// Tests for the three domain exceptions - covers constructors, getters, and messages
class ExceptionTest {

    // --- GitHubApiException ---

    @Test
    void gitHubApiException_storesStatusCodeAndMessage() {
        GitHubApiException ex = new GitHubApiException("API error", 503, "raw body");
        assertThat(ex.getMessage()).isEqualTo("API error");
        assertThat(ex.getStatusCode()).isEqualTo(503);
        assertThat(ex.getResponseBody()).isEqualTo("raw body");
    }

    @Test
    void gitHubApiException_causeConstructorSetsStatusToMinusOne() {
        RuntimeException cause = new RuntimeException("network down");
        GitHubApiException ex = new GitHubApiException("connection failed", cause);
        assertThat(ex.getStatusCode()).isEqualTo(-1);
        assertThat(ex.getCause()).isSameAs(cause);
    }

    @Test
    void gitHubApiException_toStringContainsStatusCode() {
        GitHubApiException ex = new GitHubApiException("fail", 404, null);
        assertThat(ex.toString()).contains("404");
    }

    // --- RepoNotFoundException ---

    @Test
    void repoNotFoundException_storesOwnerAndRepo() {
        RepoNotFoundException ex = new RepoNotFoundException("facebook", "react");
        assertThat(ex.getOwner()).isEqualTo("facebook");
        assertThat(ex.getRepo()).isEqualTo("react");
    }

    @Test
    void repoNotFoundException_messageContainsOwnerAndRepo() {
        RepoNotFoundException ex = new RepoNotFoundException("torvalds", "linux");
        assertThat(ex.getMessage()).contains("torvalds").contains("linux");
    }

    // --- RateLimitExceededException ---

    @Test
    void rateLimitExceededException_storesResetEpoch() {
        RateLimitExceededException ex = new RateLimitExceededException(1750000000L);
        assertThat(ex.getResetEpochSeconds()).isEqualTo(1750000000L);
    }

    @Test
    void rateLimitExceededException_messageContainsResetTime() {
        RateLimitExceededException ex = new RateLimitExceededException(9999L);
        assertThat(ex.getMessage()).contains("9999");
    }
}
