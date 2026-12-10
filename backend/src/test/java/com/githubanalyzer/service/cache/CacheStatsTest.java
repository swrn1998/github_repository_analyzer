package com.githubanalyzer.service.cache;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class CacheStatsTest {

    @Test
    void hitRateIsZeroWhenNoRequestsMade() {
        CacheStats stats = new CacheStats(0, 0, 0, 0);
        assertThat(stats.getHitRate()).isEqualTo(0.0);
    }

    @Test
    void hitRateIsOneWhenAllAreHits() {
        CacheStats stats = new CacheStats(5, 10, 0, 0);
        assertThat(stats.getHitRate()).isEqualTo(1.0);
    }

    @Test
    void hitRateIsZeroWhenAllAreMisses() {
        CacheStats stats = new CacheStats(0, 0, 10, 0);
        assertThat(stats.getHitRate()).isEqualTo(0.0);
    }

    @Test
    void hitRateIs50PercentForEqualHitsAndMisses() {
        CacheStats stats = new CacheStats(2, 5, 5, 0);
        assertThat(stats.getHitRate()).isCloseTo(0.5, within(0.001));
    }

    @Test
    void gettersReturnConstructorValues() {
        CacheStats stats = new CacheStats(3, 7, 2, 1);
        assertThat(stats.getTotalEntries()).isEqualTo(3);
        assertThat(stats.getHits()).isEqualTo(7);
        assertThat(stats.getMisses()).isEqualTo(2);
        assertThat(stats.getStaleHits()).isEqualTo(1);
    }
}
