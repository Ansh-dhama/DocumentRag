package com.example.backend.DocumentRag.Dto;


import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ChatRequestDto {
    private UUID documentId;
    @NotNull(message = "pls ask the question")
    private String question;
    private Integer topK;
    private Double minSimilarity;
    private String conversationId;
}
