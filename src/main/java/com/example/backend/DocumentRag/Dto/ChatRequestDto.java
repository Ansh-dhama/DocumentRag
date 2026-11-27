package com.example.backend.DocumentRag.Dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Schema(description = "Chat request payload for document Q&A")
public class ChatRequestDto {

    @Schema(description = "Optional document UUID to filter retrieval to a specific document", example = "d3b07384-d113-4f96-857c-2b2344799797")
    private UUID documentId;

    @Schema(description = "Question or prompt to answer based on document context", example = "What is the summary of this document?", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotBlank(message = "pls ask the question")
    private String question;

    @Schema(description = "Number of top matching chunks to retrieve for context", example = "5")
    private Integer topK;

    @Schema(description = "Minimum cosine similarity score threshold (0.0 to 1.0)", example = "0.5")
    private Double minSimilarity;

    @Schema(description = "Conversation ID for chat continuity", example = "conv-12345")
    private String conversationId;
}
