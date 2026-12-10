package com.githubanalyzer.domain;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ScoreBreakdownTest {

    @Test
    void getTotalSumsAllFourComponents() {
        ScoreBreakdown breakdown = new ScoreBreakdown(20, 18, 22, 15);
        assertThat(breakdown.getTotal()).isEqualTo(75);
    }

    @Test
    void getTotalIs100ForAllMax() {
        ScoreBreakdown breakdown = new ScoreBreakdown(25, 25, 25, 25);
        assertThat(breakdown.getTotal()).isEqualTo(100);
    }

    @Test
    void getTotalIsZeroForAllZero() {
        ScoreBreakdown breakdown = new ScoreBreakdown(0, 0, 0, 0);
        assertThat(breakdown.getTotal()).isEqualTo(0);
    }

    @Test
    void valuesAbove25AreClamped() {
        // passing 30 for each - should be clamped to 25
        ScoreBreakdown breakdown = new ScoreBreakdown(30, 30, 30, 30);
        assertThat(breakdown.getCommitActivityScore()).isEqualTo(25);
        assertThat(breakdown.getTotal()).isEqualTo(100);
    }

    @Test
    void negativeValuesAreClampedToZero() {
        ScoreBreakdown breakdown = new ScoreBreakdown(-5, -5, -5, -5);
        assertThat(breakdown.getTotal()).isEqualTo(0);
    }

    @Test
    void gettersReturnCorrectValues() {
        ScoreBreakdown breakdown = new ScoreBreakdown(10, 12, 14, 16);
        assertThat(breakdown.getCommitActivityScore()).isEqualTo(10);
        assertThat(breakdown.getIssueRatioScore()).isEqualTo(12);
        assertThat(breakdown.getCommunityScore()).isEqualTo(14);
        assertThat(breakdown.getDocumentationScore()).isEqualTo(16);
    }
}
