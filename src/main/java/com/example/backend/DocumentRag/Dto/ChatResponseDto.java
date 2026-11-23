package com.example.backend.DocumentRag.Dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Schema(description = "Chat response containing generated answer, citations, and metadata")
public class ChatResponseDto {

    @Schema(description = "LLM-generated answer synthesized from retrieved document chunks", example = "The document discusses quarterly earnings growth.")
    private String answer;

    @Schema(description = "Conversation identifier", example = "conv-12345")
    private String conversationId;

    @Schema(description = "List of document chunk citations supporting the generated answer")
    private List<CitationDto> citation;

    @Schema(description = "Total response processing time in milliseconds", example = "1250")
    private Long responseTime;
}
