package com.githubanalyzer.domain;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class AnalysisRequestTest {

    @Test
    void getCacheKey_returnsLowercaseOwnerColonRepo() {
        AnalysisRequest req = new AnalysisRequest("Facebook", "React");
        assertThat(req.getCacheKey()).isEqualTo("facebook:react");
    }

    @Test
    void getFullName_returnsOwnerSlashRepo() {
        AnalysisRequest req = new AnalysisRequest("microsoft", "vscode");
        assertThat(req.getFullName()).isEqualTo("microsoft/vscode");
    }

    @Test
    void cacheKeyIsCaseInsensitive_mixedCaseInputProducesLowerCase() {
        AnalysisRequest req = new AnalysisRequest("TORVALDS", "LINUX");
        assertThat(req.getCacheKey()).isEqualTo("torvalds:linux");
    }

    @Test
    void settersWork() {
        AnalysisRequest req = new AnalysisRequest();
        req.setOwner("owner");
        req.setRepo("repo");

        assertThat(req.getOwner()).isEqualTo("owner");
        assertThat(req.getRepo()).isEqualTo("repo");
    }
}
