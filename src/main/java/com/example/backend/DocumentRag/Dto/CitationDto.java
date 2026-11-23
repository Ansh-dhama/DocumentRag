package com.example.backend.DocumentRag.Dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;
import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Schema(description = "Citation pointing to a specific chunk within an uploaded document")
public class CitationDto {

    @Schema(description = "UUID of the source document", example = "d3b07384-d113-4f96-857c-2b2344799797")
    private UUID documentId;

    @Schema(description = "Original filename of the source document", example = "annual_report.pdf")
    private String fileName;

    @Schema(description = "Zero-based index of the chunk in the document", example = "4")
    private Integer chunkIndex;

    @Schema(description = "Page number where the content appears (if available)", example = "15")
    private Integer pageNumber;

    @Schema(description = "Excerpt of matching text from the document chunk")
    private String snippet;

    @Schema(description = "Cosine similarity score between query and chunk", example = "0.85")
    private Double similarityScore;

    @Schema(description = "Metadata attributes associated with this chunk")
    private Map<String, Object> metaData;
}
