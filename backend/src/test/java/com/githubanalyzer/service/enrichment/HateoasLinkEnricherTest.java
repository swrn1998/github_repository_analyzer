package com.githubanalyzer.service.enrichment;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class HateoasLinkEnricherTest {

    HateoasLinkEnricher enricher;

    @BeforeEach
    void setUp() {
        enricher = new HateoasLinkEnricher();
    }

    @Test
    void buildLinks_containsSelfLink() {
        Map<String, Map<String, String>> links = enricher.buildLinks("facebook", "react");
        assertThat(links).containsKey("self");
        assertThat(links.get("self").get("href")).contains("/api/analyze");
        assertThat(links.get("self").get("href")).contains("facebook").contains("react");
    }

    @Test
    void buildLinks_containsGithubLink() {
        Map<String, Map<String, String>> links = enricher.buildLinks("torvalds", "linux");
        assertThat(links.get("github").get("href"))
                .contains("github.com/torvalds/linux");
    }

    @Test
    void buildLinks_containsCompareLink() {
        Map<String, Map<String, String>> links = enricher.buildLinks("microsoft", "vscode");
        assertThat(links).containsKey("compare");
        assertThat(links.get("compare").get("href")).contains("/api/compare");
    }

    @Test
    void buildLinks_containsCacheStatsLink() {
        Map<String, Map<String, String>> links = enricher.buildLinks("owner", "repo");
        assertThat(links).containsKey("cache-stats");
        assertThat(links.get("cache-stats").get("href")).contains("/api/cache/stats");
    }

    @Test
    void buildLinks_returnsFourLinks() {
        Map<String, Map<String, String>> links = enricher.buildLinks("owner", "repo");
        assertThat(links).hasSize(4);
    }
}
