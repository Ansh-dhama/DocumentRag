package com.example.backend.DocumentRag.Dto;

import com.example.backend.DocumentRag.Entity.DocumentStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Schema(description = "Document metadata and processing status")
public class DocumentResponseDto {

    @Schema(description = "Unique identifier of the document", example = "d3b07384-d113-4f96-857c-2b2344799797")
    private UUID uuid;

    @Schema(description = "Name of the uploaded file", example = "annual_report.pdf")
    private String fileName;

    @Schema(description = "Size of the file in bytes", example = "1048576")
    private Long fileSize;

    @Schema(description = "Current processing status of the document")
    private DocumentStatus documentStatus;

    @Schema(description = "Total number of text chunks created from this document", example = "24")
    private Integer chunkSize;

    @Schema(description = "Additional information or processing notes", example = "Document processed successfully")
    private String message;

    @Schema(description = "ID of the user who uploaded the document", example = "1")
    private Long userId;
}
