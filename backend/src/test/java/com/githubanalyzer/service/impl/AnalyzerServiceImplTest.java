package com.githubanalyzer.service.impl;

import com.githubanalyzer.config.AppMetrics;
import com.githubanalyzer.domain.*;
import com.githubanalyzer.domain.enums.AlertType;
import com.githubanalyzer.domain.enums.DataSource;
import com.githubanalyzer.domain.enums.Severity;
import com.githubanalyzer.dto.github.*;
import com.githubanalyzer.dto.internal.RepoData;
import com.githubanalyzer.exception.GitHubApiException;
import com.githubanalyzer.exception.RateLimitExceededException;
import com.githubanalyzer.exception.RepoNotFoundException;
import com.githubanalyzer.service.TrendsService;
import com.githubanalyzer.service.alert.AlertEngine;
import com.githubanalyzer.service.cache.CacheService;
import com.githubanalyzer.service.enrichment.HateoasLinkEnricher;
import com.githubanalyzer.service.enrichment.LanguageDistributionEnricher;
import com.githubanalyzer.service.github.impl.SpringWebClientGitHubApiClient;
import com.githubanalyzer.service.mock.MockDataProvider;
import com.githubanalyzer.service.scoring.HealthScoreCalculator;
import io.micrometer.core.instrument.Timer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.Callable;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)  // shared @BeforeEach stubs not used by every test
class AnalyzerServiceImplTest {

    @Mock SpringWebClientGitHubApiClient githubClient;
    @Mock CacheService cacheService;
    @Mock HealthScoreCalculator scoreCalculator;
    @Mock AlertEngine alertEngine;
    @Mock MockDataProvider mockProvider;
    @Mock LanguageDistributionEnricher languageEnricher;
    @Mock HateoasLinkEnricher hateoasEnricher;
    @Mock TrendsService trendsService;
    @Mock AppMetrics appMetrics;
    @Mock Timer timer;

    AnalyzerServiceImpl service;

    // a minimal GitHubRepoDTO so fetchRepoDetails doesn't NPE
    GitHubRepoDTO repoDTO;

    // what fetchSupportingDataParallel returns
    SpringWebClientGitHubApiClient.SupportingData emptySupporting;

    @BeforeEach
    void setUp() throws Exception {
        service = new AnalyzerServiceImpl(
                githubClient, cacheService, scoreCalculator, alertEngine,
                mockProvider, languageEnricher, hateoasEnricher, trendsService, appMetrics);

        // build a minimal repo DTO
        repoDTO = new GitHubRepoDTO();
        repoDTO.setStargazersCount(1000);
        repoDTO.setForksCount(100);
        repoDTO.setWatchersCount(50);
        repoDTO.setOpenIssuesCount(5);
        repoDTO.setDefaultBranch("main");
        repoDTO.setDescription("test repo");
        repoDTO.setHasTopics(true);
        repoDTO.setHasWiki(false);
        repoDTO.setName("repo");
        repoDTO.setCreatedAt(Instant.now());
        repoDTO.setUpdatedAt(Instant.now());
        repoDTO.setPushedAt(Instant.now());

        emptySupporting = new SpringWebClientGitHubApiClient.SupportingData(
                Collections.emptyList(), Collections.emptyMap(),
                Collections.emptyList(), Collections.emptyList());

        // wire timer to actually call the callable
        when(appMetrics.getGitHubApiLatencyTimer()).thenReturn(timer);
        when(timer.recordCallable(any(Callable.class))).thenAnswer(inv ->
                ((Callable<?>) inv.getArgument(0)).call());

        // default enricher returns
        when(languageEnricher.enrich(any())).thenReturn(
                new LanguageDistribution(Map.of(), Map.of(), "Java"));
        when(hateoasEnricher.buildLinks(any(), any())).thenReturn(Map.of());
        when(scoreCalculator.calculate(any())).thenReturn(
                HealthScore.of(80, "B", new ScoreBreakdown(20, 20, 20, 20)));
        when(alertEngine.evaluate(any())).thenReturn(Collections.emptyList());
    }

    // ── Cache hit ────────────────────────────────────────────────────────────

    @Test
    void analyze_returnsCachedResponse_whenCacheHit() {
        AnalysisResponse cached = buildResponse("owner", "repo", DataSource.CACHE);
        when(cacheService.get("owner:repo")).thenReturn(Optional.of(cached));

        AnalysisResponse result = service.analyze(new AnalysisRequest("owner", "repo", false));

        assertThat(result.getSource()).isEqualTo(DataSource.CACHE);
        verify(githubClient, never()).fetchRepoDetails(any(), any());
    }

    // ── Live fetch ───────────────────────────────────────────────────────────

    @Test
    void analyze_callsGitHubAndReturnsLiveResponse_onCacheMiss() throws Exception {
        when(cacheService.get(any())).thenReturn(Optional.empty());
        when(githubClient.fetchRepoDetails("owner", "repo")).thenReturn(repoDTO);
        when(githubClient.fetchSupportingDataParallel("owner", "repo")).thenReturn(emptySupporting);

        AnalysisResponse result = service.analyze(new AnalysisRequest("owner", "repo", false));

        assertThat(result.getSource()).isEqualTo(DataSource.LIVE);
        assertThat(result.getOwner()).isEqualTo("owner");
        verify(cacheService).put(eq("owner:repo"), any());
    }

    // ── RepoNotFoundException propagates ─────────────────────────────────────

    @Test
    void analyze_throwsRepoNotFound_when404FromGitHub() {
        when(cacheService.get(any())).thenReturn(Optional.empty());
        when(githubClient.fetchRepoDetails(any(), any()))
                .thenThrow(new RepoNotFoundException("owner", "gone"));

        assertThatThrownBy(() -> service.analyze(new AnalysisRequest("owner", "gone", false)))
                .isInstanceOf(RepoNotFoundException.class);

        verify(appMetrics).recordGitHubApiFailure();
    }

    // ── Rate limit fallback to stale ─────────────────────────────────────────

    @Test
    void analyze_returnsStaleCache_onRateLimitExceeded() throws Exception {
        AnalysisResponse stale = buildResponse("owner", "repo", DataSource.STALE);
        when(cacheService.get(any())).thenReturn(Optional.empty());
        when(cacheService.getStale(any())).thenReturn(Optional.of(stale));
        when(githubClient.fetchRepoDetails(any(), any()))
                .thenThrow(new RateLimitExceededException(9999L));

        AnalysisResponse result = service.analyze(new AnalysisRequest("owner", "repo", false));

        assertThat(result.getSource()).isEqualTo(DataSource.STALE);
        assertThat(result.getNotice()).isNotBlank();
    }

    // ── GitHub API failure fallback to stale ─────────────────────────────────

    @Test
    void analyze_returnsStaleCache_onGitHubApiException() throws Exception {
        AnalysisResponse stale = buildResponse("owner", "repo", DataSource.STALE);
        when(cacheService.get(any())).thenReturn(Optional.empty());
        when(cacheService.getStale(any())).thenReturn(Optional.of(stale));
        when(githubClient.fetchRepoDetails(any(), any()))
                .thenThrow(new GitHubApiException("GitHub down", 503, null));

        AnalysisResponse result = service.analyze(new AnalysisRequest("owner", "repo", false));

        assertThat(result.getSource()).isEqualTo(DataSource.STALE);
    }

    // ── No stale + API failure → 503 ─────────────────────────────────────────

    @Test
    void analyze_throws503_whenApiFailsAndNoCacheExists() {
        when(cacheService.get(any())).thenReturn(Optional.empty());
        when(cacheService.getStale(any())).thenReturn(Optional.empty());
        when(githubClient.fetchRepoDetails(any(), any()))
                .thenThrow(new GitHubApiException("GitHub down", 503, null));

        assertThatThrownBy(() -> service.analyze(new AnalysisRequest("owner", "repo", false)))
                .isInstanceOf(GitHubApiException.class);
    }

    // ── Offline mode: cache hit ──────────────────────────────────────────────

    @Test
    void analyze_offline_returnsCacheHit_withoutCallingGitHub() {
        AnalysisResponse cached = buildResponse("owner", "repo", DataSource.CACHE);
        when(cacheService.get(any())).thenReturn(Optional.of(cached));

        AnalysisResponse result = service.analyze(new AnalysisRequest("owner", "repo", true));

        assertThat(result.getSource()).isEqualTo(DataSource.CACHE);
        verify(githubClient, never()).fetchRepoDetails(any(), any());
    }

    // ── Offline mode: stale fallback ─────────────────────────────────────────

    @Test
    void analyze_offline_returnsStale_whenNoCacheFreshEntry() {
        AnalysisResponse stale = buildResponse("owner", "repo", DataSource.STALE);
        when(cacheService.get(any())).thenReturn(Optional.empty());
        when(cacheService.getStale(any())).thenReturn(Optional.of(stale));

        AnalysisResponse result = service.analyze(new AnalysisRequest("owner", "repo", true));

        assertThat(result.getSource()).isEqualTo(DataSource.STALE);
        verify(githubClient, never()).fetchRepoDetails(any(), any());
    }

    // ── Offline mode: mock fallback ──────────────────────────────────────────

    @Test
    void analyze_offline_returnsMock_whenNoCacheAtAll() {
        AnalysisResponse mockData = buildResponse("owner", "repo", DataSource.MOCK);
        when(cacheService.get(any())).thenReturn(Optional.empty());
        when(cacheService.getStale(any())).thenReturn(Optional.empty());
        when(mockProvider.getMockData("owner", "repo")).thenReturn(mockData);

        AnalysisResponse result = service.analyze(new AnalysisRequest("owner", "repo", true));

        assertThat(result.getSource()).isEqualTo(DataSource.MOCK);
        verify(githubClient, never()).fetchRepoDetails(any(), any());
    }

    // ── Compare ──────────────────────────────────────────────────────────────

    @Test
    void compare_analyzesBoothReposAndReturnsComparisonResponse() throws Exception {
        when(cacheService.get(any())).thenReturn(Optional.empty());
        when(githubClient.fetchRepoDetails(any(), any())).thenReturn(repoDTO);
        when(githubClient.fetchSupportingDataParallel(any(), any())).thenReturn(emptySupporting);

        ComparisonResponse result = service.compare(
                new AnalysisRequest("ownerA", "repoA", false),
                new AnalysisRequest("ownerB", "repoB", false));

        assertThat(result.getRepoA().getOwner()).isEqualTo("ownerA");
        assertThat(result.getRepoB().getOwner()).isEqualTo("ownerB");
        assertThat(result.getWinner()).isNotNull();
        verify(appMetrics).recordComparison();
    }

    // ── Alerts are recorded as metrics ──────────────────────────────────────

    @Test
    void analyze_recordsAlertMetrics_forAllAlertTypes() throws Exception {
        when(cacheService.get(any())).thenReturn(Optional.empty());
        when(githubClient.fetchRepoDetails(any(), any())).thenReturn(repoDTO);
        when(githubClient.fetchSupportingDataParallel(any(), any())).thenReturn(emptySupporting);
        when(alertEngine.evaluate(any())).thenReturn(List.of(
                Alert.of(AlertType.INACTIVE_REPO, "inactive", Severity.WARNING),
                Alert.of(AlertType.HIGH_ISSUE_BACKLOG, "high issues", Severity.WARNING),
                Alert.of(AlertType.NO_TESTS, "no tests", Severity.WARNING),
                Alert.of(AlertType.SECURITY_VULNERABILITIES, "security", Severity.CRITICAL)
        ));

        service.analyze(new AnalysisRequest("owner", "repo", false));

        verify(appMetrics).recordInactiveRepoAlert();
        verify(appMetrics).recordHighIssueBacklogAlert();
        verify(appMetrics).recordNoTestInfraAlert();
        verify(appMetrics).recordSecurityVulnAlert();
    }

    // ── Trend snapshot failure is non-fatal ──────────────────────────────────

    @Test
    void analyze_continuesNormally_whenTrendSnapshotFails() throws Exception {
        when(cacheService.get(any())).thenReturn(Optional.empty());
        when(githubClient.fetchRepoDetails(any(), any())).thenReturn(repoDTO);
        when(githubClient.fetchSupportingDataParallel(any(), any())).thenReturn(emptySupporting);
        doThrow(new RuntimeException("trends storage full"))
                .when(trendsService).recordSnapshot(any(), any(), any());

        // should not throw even though trend recording failed
        AnalysisResponse result = service.analyze(new AnalysisRequest("owner", "repo", false));
        assertThat(result).isNotNull();
    }

    // ── Helper ───────────────────────────────────────────────────────────────

    private AnalysisResponse buildResponse(String owner, String repo, DataSource source) {
        return AnalysisResponse.builder()
                .owner(owner).repo(repo)
                .stats(RepoStats.builder()
                        .stars(100).forks(10).watchers(5).openIssues(2)
                        .defaultBranch("main").description("desc")
                        .license("MIT").hasWiki(false).hasTopics(false)
                        .createdAt(Instant.now()).updatedAt(Instant.now()).pushedAt(Instant.now())
                        .build())
                .healthScore(HealthScore.of(75, "B", new ScoreBreakdown(19, 19, 19, 18)))
                .alerts(Collections.emptyList())
                .languages(new LanguageDistribution(Map.of(), Map.of(), "Java"))
                .contributorActivity(ContributorActivity.builder()
                        .totalContributors(5).totalCommitsLast52Weeks(50)
                        .lastCommitDate(Instant.now()).topContributors(Collections.emptyList())
                        .build())
                .source(source)
                .cachedAt(source == DataSource.LIVE ? null : Instant.now())
                .build();
    }
}
