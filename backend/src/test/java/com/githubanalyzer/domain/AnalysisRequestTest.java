package com.githubanalyzer.domain;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class AnalysisRequestTest {

    @Test
    void getCacheKey_returnsLowercaseOwnerColonRepo() {
        AnalysisRequest req = new AnalysisRequest("Facebook", "React", false);
        assertThat(req.getCacheKey()).isEqualTo("facebook:react");
    }

    @Test
    void getFullName_returnsOwnerSlashRepo() {
        AnalysisRequest req = new AnalysisRequest("microsoft", "vscode", false);
        assertThat(req.getFullName()).isEqualTo("microsoft/vscode");
    }

    @Test
    void offlineModeIsFalseByDefault() {
        AnalysisRequest req = new AnalysisRequest("owner", "repo", false);
        assertThat(req.isOfflineMode()).isFalse();
    }

    @Test
    void offlineModeCanBeSetToTrue() {
        AnalysisRequest req = new AnalysisRequest("owner", "repo", true);
        assertThat(req.isOfflineMode()).isTrue();
    }

    @Test
    void cacheKeyIsCaseInsensitive_mixedCaseInputProducesLowerCase() {
        AnalysisRequest req = new AnalysisRequest("TORVALDS", "LINUX", false);
        assertThat(req.getCacheKey()).isEqualTo("torvalds:linux");
    }

    @Test
    void settersWork() {
        AnalysisRequest req = new AnalysisRequest();
        req.setOwner("owner");
        req.setRepo("repo");
        req.setOfflineMode(true);

        assertThat(req.getOwner()).isEqualTo("owner");
        assertThat(req.getRepo()).isEqualTo("repo");
        assertThat(req.isOfflineMode()).isTrue();
    }
}
