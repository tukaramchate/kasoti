package com.tukaram.kasoti.dto;

import com.tukaram.kasoti.model.QuestionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Question as seen by the quiz owner (or an admin): includes the answer key.
 * Never return this to students; they get {@link QuestionDTO}.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TeacherQuestionDTO {
    private Long id;
    private String text;
    private QuestionType questionType;
    private List<String> options;
    private String correctOption;
    private List<String> correctOptions;
    private String modelAnswer;
    private String keywords;
    private Integer marks;
}
