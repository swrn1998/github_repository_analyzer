package com.githubanalyzer.service.cache;

import com.githubanalyzer.domain.*;
import com.githubanalyzer.domain.enums.DataSource;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Collections;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class CacheEntryTest {

    private AnalysisResponse buildResponse() {
        return AnalysisResponse.builder()
                .owner("owner").repo("repo")
                .stats(RepoStats.builder()
                        .stars(10).forks(1).watchers(1).openIssues(0)
                        .defaultBranch("main").description("desc")
                        .license("MIT").hasWiki(false).hasTopics(false)
                        .createdAt(Instant.now()).updatedAt(Instant.now()).pushedAt(Instant.now())
                        .build())
                .healthScore(HealthScore.of(60, "C", new ScoreBreakdown(15, 15, 15, 15)))
                .alerts(Collections.emptyList())
                .languages(new LanguageDistribution(Map.of("Java", 1000L), Map.of("Java", 100.0), "Java"))
                .contributorActivity(ContributorActivity.builder()
                        .totalContributors(1).totalCommitsLast52Weeks(5)
                        .lastCommitDate(Instant.now()).topContributors(Collections.emptyList())
                        .build())
                .source(DataSource.LIVE).cachedAt(null)
                .build();
    }

    @Test
    void freshEntryIsNotExpired() {
        CacheEntry entry = new CacheEntry(buildResponse(), 60_000L);
        assertThat(entry.isExpired()).isFalse();
    }

    @Test
    void entryWithZeroTtlExpiresImmediately() throws InterruptedException {
        CacheEntry entry = new CacheEntry(buildResponse(), 0L);
        Thread.sleep(5);
        assertThat(entry.isExpired()).isTrue();
    }

    @Test
    void newEntryIsNotStale() {
        CacheEntry entry = new CacheEntry(buildResponse(), 60_000L);
        assertThat(entry.isStale()).isFalse();
    }

    @Test
    void markStale_flipsStaleFlagToTrue() {
        CacheEntry entry = new CacheEntry(buildResponse(), 60_000L);
        entry.markStale();
        assertThat(entry.isStale()).isTrue();
    }

    @Test
    void getDataReturnsSameInstance() {
        AnalysisResponse data = buildResponse();
        CacheEntry entry = new CacheEntry(data, 60_000L);
        assertThat(entry.getData()).isSameAs(data);
    }

    @Test
    void expiresAtIsAfterCreatedAt() {
        CacheEntry entry = new CacheEntry(buildResponse(), 60_000L);
        assertThat(entry.getExpiresAt()).isAfter(entry.getCreatedAt());
    }
}
