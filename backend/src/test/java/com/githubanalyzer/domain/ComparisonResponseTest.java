package com.githubanalyzer.domain;

import com.githubanalyzer.domain.enums.DataSource;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Collections;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class ComparisonResponseTest {

    private AnalysisResponse buildResponse(String owner, String repo, int score) {
        String grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : "D";
        return AnalysisResponse.builder()
                .owner(owner).repo(repo)
                .stats(RepoStats.builder()
                        .stars(100).forks(10).watchers(5).openIssues(0)
                        .defaultBranch("main").description("desc")
                        .license("MIT").hasWiki(false).hasTopics(false)
                        .createdAt(Instant.now()).updatedAt(Instant.now()).pushedAt(Instant.now())
                        .build())
                .healthScore(HealthScore.of(score, grade,
                        new ScoreBreakdown(score / 4, score / 4, score / 4, score - 3 * (score / 4))))
                .alerts(Collections.emptyList())
                .languages(new LanguageDistribution(Map.of("Java", 1000L), Map.of("Java", 100.0), "Java"))
                .contributorActivity(ContributorActivity.builder()
                        .totalContributors(1).totalCommitsLast52Weeks(10)
                        .lastCommitDate(Instant.now()).topContributors(Collections.emptyList())
                        .build())
                .source(DataSource.LIVE).cachedAt(null)
                .build();
    }

    @Test
    void repoAWinsWhenItHasHigherScore() {
        AnalysisResponse repoA = buildResponse("facebook", "react", 88);
        AnalysisResponse repoB = buildResponse("vuejs", "vue", 72);

        ComparisonResponse result = new ComparisonResponse(repoA, repoB);

        assertThat(result.getWinner()).isEqualTo("facebook/react");
        assertThat(result.getHealthScoreDelta()).isEqualTo(16);
        assertThat(result.getSummary()).contains("facebook/react");
    }

    @Test
    void repoBWinsWhenItHasHigherScore() {
        AnalysisResponse repoA = buildResponse("old-org", "old-lib", 55);
        AnalysisResponse repoB = buildResponse("microsoft", "vscode", 91);

        ComparisonResponse result = new ComparisonResponse(repoA, repoB);

        assertThat(result.getWinner()).isEqualTo("microsoft/vscode");
        assertThat(result.getHealthScoreDelta()).isNegative();
    }

    @Test
    void tieWhenBothScoresAreEqual() {
        AnalysisResponse repoA = buildResponse("org1", "repoA", 80);
        AnalysisResponse repoB = buildResponse("org2", "repoB", 80);

        ComparisonResponse result = new ComparisonResponse(repoA, repoB);

        assertThat(result.getWinner()).isEqualTo("tie");
        assertThat(result.getHealthScoreDelta()).isEqualTo(0);
        assertThat(result.getSummary()).contains("equal");
    }

    @Test
    void responsesContainBothRepos() {
        AnalysisResponse repoA = buildResponse("ownerA", "repoA", 85);
        AnalysisResponse repoB = buildResponse("ownerB", "repoB", 70);

        ComparisonResponse result = new ComparisonResponse(repoA, repoB);

        assertThat(result.getRepoA().getOwner()).isEqualTo("ownerA");
        assertThat(result.getRepoB().getOwner()).isEqualTo("ownerB");
    }
}
