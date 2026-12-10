package com.githubanalyzer.service.impl;

import com.githubanalyzer.domain.*;
import com.githubanalyzer.domain.enums.DataSource;
import com.githubanalyzer.util.RepoDataTestFixtures;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Collections;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class InMemoryTrendsServiceTest {

    InMemoryTrendsService service;

    @BeforeEach
    void setUp() {
        service = new InMemoryTrendsService();
        // inject the @Value field since we're not using Spring context
        ReflectionTestUtils.setField(service, "maxSnapshotsPerRepo", 30);
    }

    // builds a minimal AnalysisResponse to record as a snapshot
    private AnalysisResponse buildAnalysis(String owner, String repo, int score, int stars) {
        return AnalysisResponse.builder()
                .owner(owner).repo(repo)
                .stats(RepoStats.builder()
                        .stars(stars).forks(100).watchers(50).openIssues(10)
                        .defaultBranch("main").description("test")
                        .license("MIT").hasWiki(false).hasTopics(false)
                        .createdAt(Instant.now()).updatedAt(Instant.now()).pushedAt(Instant.now())
                        .build())
                .healthScore(HealthScore.of(score, "B", new ScoreBreakdown(score / 4, score / 4, score / 4,
                        score - 3 * (score / 4))))
                .alerts(Collections.emptyList())
                .languages(new LanguageDistribution(
                        Map.of("Java", 1000L), Map.of("Java", 100.0), "Java"))
                .contributorActivity(ContributorActivity.builder()
                        .totalContributors(10).totalCommitsLast52Weeks(50)
                        .lastCommitDate(Instant.now()).topContributors(Collections.emptyList())
                        .build())
                .source(DataSource.LIVE).cachedAt(null)
                .build();
    }

    @Test
    void getTrends_returnsEmptyMessageWhenNoSnapshotsExist() {
        TrendsResponse result = service.getTrends("nobody", "nothing");

        assertThat(result.getSnapshots()).isEmpty();
        assertThat(result.getMessage()).isNotBlank();
    }

    @Test
    void recordSnapshot_thenGetTrends_returnsOneSnapshot() {
        service.recordSnapshot("owner", "repo", buildAnalysis("owner", "repo", 80, 1000));

        TrendsResponse result = service.getTrends("owner", "repo");

        assertThat(result.getSnapshots()).hasSize(1);
        assertThat(result.getSnapshots().get(0).getHealthScore()).isEqualTo(80);
    }

    @Test
    void recordSnapshot_multipleSnapshots_sortedByTimeAscending() throws InterruptedException {
        service.recordSnapshot("owner", "repo", buildAnalysis("owner", "repo", 60, 500));
        Thread.sleep(10); // small pause so timestamps differ
        service.recordSnapshot("owner", "repo", buildAnalysis("owner", "repo", 80, 600));

        TrendsResponse result = service.getTrends("owner", "repo");

        assertThat(result.getSnapshots()).hasSize(2);
        // first snapshot should be the older one (ascending order)
        assertThat(result.getSnapshots().get(0).getHealthScore()).isEqualTo(60);
        assertThat(result.getSnapshots().get(1).getHealthScore()).isEqualTo(80);
    }

    @Test
    void getTrends_withTwoSnapshots_returnsSummary() throws InterruptedException {
        service.recordSnapshot("owner", "repo", buildAnalysis("owner", "repo", 60, 500));
        Thread.sleep(10);
        service.recordSnapshot("owner", "repo", buildAnalysis("owner", "repo", 80, 600));

        TrendsResponse result = service.getTrends("owner", "repo");

        assertThat(result.getSummary()).isNotNull();
        assertThat(result.getSummary().getHealthScoreChange()).isEqualTo(20);
    }

    @Test
    void getTrends_improvingTrendDetected() throws InterruptedException {
        service.recordSnapshot("owner", "repo", buildAnalysis("owner", "repo", 50, 100));
        Thread.sleep(10);
        service.recordSnapshot("owner", "repo", buildAnalysis("owner", "repo", 80, 200));

        TrendsResponse result = service.getTrends("owner", "repo");

        assertThat(result.getSummary().getHealthScoreTrend()).isEqualTo("IMPROVING");
    }

    @Test
    void getTrends_decliningTrendDetected() throws InterruptedException {
        service.recordSnapshot("owner", "repo", buildAnalysis("owner", "repo", 85, 500));
        Thread.sleep(10);
        service.recordSnapshot("owner", "repo", buildAnalysis("owner", "repo", 60, 480));

        TrendsResponse result = service.getTrends("owner", "repo");

        assertThat(result.getSummary().getHealthScoreTrend()).isEqualTo("DECLINING");
    }

    @Test
    void getTrends_stableTrendWhenChangeIsSmall() throws InterruptedException {
        service.recordSnapshot("owner", "repo", buildAnalysis("owner", "repo", 75, 300));
        Thread.sleep(10);
        service.recordSnapshot("owner", "repo", buildAnalysis("owner", "repo", 78, 310));

        TrendsResponse result = service.getTrends("owner", "repo");

        assertThat(result.getSummary().getHealthScoreTrend()).isEqualTo("STABLE");
    }

    @Test
    void getTrends_singleSnapshotReturnsInsufficientData() {
        service.recordSnapshot("owner", "repo", buildAnalysis("owner", "repo", 70, 200));

        TrendsResponse result = service.getTrends("owner", "repo");

        assertThat(result.getSummary().getHealthScoreTrend()).isEqualTo("INSUFFICIENT_DATA");
    }

    @Test
    void getTotalSnapshotCount_returnsCorrectCount() {
        service.recordSnapshot("org", "repoA", buildAnalysis("org", "repoA", 70, 100));
        service.recordSnapshot("org", "repoA", buildAnalysis("org", "repoA", 72, 110));
        service.recordSnapshot("org", "repoB", buildAnalysis("org", "repoB", 65, 50));

        assertThat(service.getTotalSnapshotCount()).isEqualTo(3);
    }

    @Test
    void clearAll_removesAllSnapshots() {
        service.recordSnapshot("org", "repo", buildAnalysis("org", "repo", 80, 500));
        service.recordSnapshot("org", "repo", buildAnalysis("org", "repo", 82, 520));

        service.clearAll();

        assertThat(service.getTotalSnapshotCount()).isEqualTo(0);
        assertThat(service.getTrends("org", "repo").getSnapshots()).isEmpty();
    }

    @Test
    void lookupIsCaseInsensitive() {
        service.recordSnapshot("Owner", "Repo", buildAnalysis("Owner", "Repo", 75, 200));

        // should find it with lowercase key
        TrendsResponse result = service.getTrends("owner", "repo");
        assertThat(result.getSnapshots()).hasSize(1);
    }

    @Test
    void starsGrowthCalculatedCorrectly() throws InterruptedException {
        service.recordSnapshot("org", "repo", buildAnalysis("org", "repo", 70, 1000));
        Thread.sleep(10);
        service.recordSnapshot("org", "repo", buildAnalysis("org", "repo", 72, 1200));

        TrendsResponse result = service.getTrends("org", "repo");

        assertThat(result.getSummary().getStarsGrowth()).isEqualTo(200);
    }
}
