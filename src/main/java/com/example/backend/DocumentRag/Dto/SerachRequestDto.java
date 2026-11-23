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
@Schema(description = "Semantic search request payload")
public class SerachRequestDto {

    @Schema(description = "Text query to search for semantically relevant chunks", example = "revenue and financial growth", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotBlank(message = "Query could not be null")
    private String query;

    @Schema(description = "Optional document UUID to restrict search scope", example = "d3b07384-d113-4f96-857c-2b2344799797")
    private UUID documentId;

    @Schema(description = "Maximum number of matching chunks to return", example = "5")
    private Integer topK;

    @Schema(description = "Minimum cosine similarity threshold (0.0 to 1.0)", example = "0.5")
    private Double similaritySearch;
}
