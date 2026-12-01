package com.tukaram.kasoti.service;

import com.tukaram.kasoti.exception.BadRequestException;
import com.tukaram.kasoti.model.Question;
import com.tukaram.kasoti.model.QuestionType;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class QuestionValidatorTest {

    private final QuestionValidator validator = new QuestionValidator();

    private static Question q(QuestionType type, List<String> options, String correct, List<String> corrects) {
        return Question.builder()
                .text("Sample question?")
                .questionType(type)
                .options(options)
                .correctOption(correct)
                .correctOptions(corrects)
                .build();
    }

    @Nested
    class Mcq {
        @Test
        void validMcqPasses() {
            assertThatCode(() -> validator.validate(q(QuestionType.MCQ, List.of("A", "B", "C"), "B", null), 0))
                    .doesNotThrowAnyException();
        }

        @Test
        void nullTypeDefaultsToMcq() {
            assertThatCode(() -> validator.validate(q(null, List.of("A", "B"), "A", null), 0))
                    .doesNotThrowAnyException();
        }

        @Test
        void correctOptionMustBeInOptions() {
            assertThatThrownBy(() -> validator.validate(q(QuestionType.MCQ, List.of("A", "B"), "Z", null), 0))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("Question 1")
                    .hasMessageContaining("must be one of the provided options");
        }

        @Test
        void missingCorrectOptionFails() {
            assertThatThrownBy(() -> validator.validate(q(QuestionType.MCQ, List.of("A", "B"), " ", null), 2))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("Question 3")
                    .hasMessageContaining("correctOption is required");
        }

        @Test
        void tooFewOptionsFails() {
            assertThatThrownBy(() -> validator.validate(q(QuestionType.MCQ, List.of("A"), "A", null), 0))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("between 2 and 10 options");
        }

        @Test
        void tooManyOptionsFails() {
            List<String> eleven = List.of("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11");
            assertThatThrownBy(() -> validator.validate(q(QuestionType.MCQ, eleven, "1", null), 0))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("found 11");
        }

        @Test
        void noOptionsFails() {
            assertThatThrownBy(() -> validator.validate(q(QuestionType.MCQ, null, "A", null), 0))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("options are required");
        }
    }

    @Nested
    class Msq {
        @Test
        void validMsqPasses() {
            assertThatCode(() -> validator.validate(
                    q(QuestionType.MSQ, List.of("A", "B", "C"), null, List.of("A", "C")), 0))
                    .doesNotThrowAnyException();
        }

        @Test
        void emptyCorrectOptionsFails() {
            assertThatThrownBy(() -> validator.validate(
                    q(QuestionType.MSQ, List.of("A", "B"), null, List.of()), 0))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("correctOptions list is required");
        }

        @Test
        void duplicateCorrectOptionsFails() {
            assertThatThrownBy(() -> validator.validate(
                    q(QuestionType.MSQ, List.of("A", "B", "C"), null, List.of("A", "A")), 0))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("must not contain duplicates");
        }

        @Test
        void allOptionsCorrectFails() {
            assertThatThrownBy(() -> validator.validate(
                    q(QuestionType.MSQ, List.of("A", "B"), null, List.of("A", "B")), 0))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("cannot include all options");
        }

        @Test
        void unknownCorrectOptionFails() {
            assertThatThrownBy(() -> validator.validate(
                    q(QuestionType.MSQ, List.of("A", "B", "C"), null, List.of("X")), 0))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("'X'");
        }
    }

    @Nested
    class TrueFalse {
        @Test
        void validTrueFalsePasses() {
            assertThatCode(() -> validator.validate(
                    q(QuestionType.TRUE_FALSE, List.of("True", "False"), "False", null), 0))
                    .doesNotThrowAnyException();
        }

        @Test
        void wrongOptionsFail() {
            assertThatThrownBy(() -> validator.validate(
                    q(QuestionType.TRUE_FALSE, List.of("Yes", "No"), "Yes", null), 0))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("exactly 'True' and 'False'");
        }

        @Test
        void invalidAnswerFails() {
            assertThatThrownBy(() -> validator.validate(
                    q(QuestionType.TRUE_FALSE, List.of("True", "False"), "Maybe", null), 0))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("must be 'True' or 'False'");
        }
    }

    @Nested
    class Descriptive {
        @Test
        void validDescriptivePasses() {
            assertThatCode(() -> validator.validate(q(QuestionType.DESCRIPTIVE, null, null, null), 0))
                    .doesNotThrowAnyException();
        }

        @Test
        void descriptiveWithOptionsFails() {
            assertThatThrownBy(() -> validator.validate(
                    q(QuestionType.DESCRIPTIVE, List.of("A", "B"), null, null), 0))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("must not have options");
        }

        @Test
        void descriptiveWithCorrectOptionFails() {
            assertThatThrownBy(() -> validator.validate(
                    q(QuestionType.DESCRIPTIVE, null, "A", null), 0))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("must not have correctOption");
        }
    }
}
