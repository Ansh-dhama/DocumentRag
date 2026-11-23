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
@Schema(description = "Result of semantic similarity search")
public class SerachResultDto {

    @Schema(description = "The executed query", example = "revenue and financial growth")
    private String query;

    @Schema(description = "Total number of matching chunks found", example = "3")
    private int totalMatches;

    @Schema(description = "List of matching chunk citations ordered by similarity score")
    private List<CitationDto> matches;
}
