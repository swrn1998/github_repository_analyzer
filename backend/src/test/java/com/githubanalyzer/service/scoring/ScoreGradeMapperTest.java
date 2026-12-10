package com.githubanalyzer.service.scoring;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class ScoreGradeMapperTest {

    ScoreGradeMapper mapper;

    @BeforeEach
    void setUp() {
        mapper = new ScoreGradeMapper();
    }

    @ParameterizedTest
    @CsvSource({
        "100, A",
        "90,  A",
        "89,  B",
        "75,  B",
        "74,  C",
        "60,  C",
        "59,  D",
        "40,  D",
        "39,  F",
        "0,   F"
    })
    void toGrade_returnsCorrectGradeAtEachBoundary(int score, String expectedGrade) {
        assertThat(mapper.toGrade(score)).isEqualTo(expectedGrade);
    }

    @ParameterizedTest
    @CsvSource({
        "A, Excellent",
        "B, Good",
        "C, Fair",
        "D, Poor",
        "F, Critical"
    })
    void toLabel_returnsCorrectLabelForEachGrade(String grade, String expectedLabel) {
        assertThat(mapper.toLabel(grade)).isEqualTo(expectedLabel);
    }

    @Test
    void toLabel_returnsUnknownForUnrecognisedGrade() {
        assertThat(mapper.toLabel("Z")).isEqualTo("Unknown");
    }
}
