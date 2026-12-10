package com.githubanalyzer.service.mock;

import com.githubanalyzer.domain.AnalysisResponse;
import com.githubanalyzer.domain.enums.DataSource;
import com.githubanalyzer.service.mock.impl.StaticMockDataProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class StaticMockDataProviderTest {

    StaticMockDataProvider provider;

    @BeforeEach
    void setUp() {
        provider = new StaticMockDataProvider();
    }

    @ParameterizedTest
    @CsvSource({
        "facebook, react,   facebook, react,   JavaScript",
        "microsoft, vscode, microsoft, vscode, TypeScript",
        "torvalds, linux,   torvalds, linux,   C"
    })
    void returnsCorrectMockForKnownRepos(String owner, String repo,
                                          String expectedOwner, String expectedRepo,
                                          String expectedPrimaryLang) {
        AnalysisResponse result = provider.getMockData(owner, repo);

        assertThat(result.getOwner()).isEqualTo(expectedOwner);
        assertThat(result.getRepo()).isEqualTo(expectedRepo);
        assertThat(result.getSource()).isEqualTo(DataSource.MOCK);
        assertThat(result.getLanguages().getPrimaryLanguage()).isEqualTo(expectedPrimaryLang);
    }

    @Test
    void returnsDefaultMockForUnknownRepo() {
        AnalysisResponse result = provider.getMockData("random-user", "unknown-repo");

        assertThat(result.getOwner()).isEqualTo("random-user");
        assertThat(result.getRepo()).isEqualTo("unknown-repo");
        assertThat(result.getSource()).isEqualTo(DataSource.MOCK);
        assertThat(result.getHealthScore()).isNotNull();
    }

    @Test
    void lookupIsCaseInsensitive() {
        // Keys are stored lowercase - upper case input should still match
        AnalysisResponse result = provider.getMockData("FACEBOOK", "REACT");
        assertThat(result.getOwner()).isEqualTo("facebook");
    }

    @Test
    void allMocksHaveNonNullHealthScore() {
        assertThat(provider.getMockData("facebook", "react").getHealthScore()).isNotNull();
        assertThat(provider.getMockData("microsoft", "vscode").getHealthScore()).isNotNull();
        assertThat(provider.getMockData("torvalds", "linux").getHealthScore()).isNotNull();
    }

    @Test
    void allMocksHaveNonNullStats() {
        AnalysisResponse result = provider.getMockData("facebook", "react");
        assertThat(result.getStats()).isNotNull();
        assertThat(result.getStats().getStars()).isGreaterThan(0);
    }
}
