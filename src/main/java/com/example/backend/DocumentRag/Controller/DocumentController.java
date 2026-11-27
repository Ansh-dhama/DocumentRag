package com.example.backend.DocumentRag.Controller;

import com.example.backend.DocumentRag.Dto.ApiResponse;
import com.example.backend.DocumentRag.Dto.DocumentResponseDto;
import com.example.backend.DocumentRag.Entity.User;
import com.example.backend.DocumentRag.Service.DocumentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/document")
@RequiredArgsConstructor
@Tag(name = "Document Management", description = "Endpoints for uploading, processing, and retrieving documents")
public class DocumentController {

    private final DocumentService documentService;

    @Operation(
            summary = "Upload and process a single document",
            description = "Uploads a document (PDF, DOCX, TXT, etc.), parses text, splits it into chunks, and stores embeddings in the vector store."
    )
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<DocumentResponseDto>> uploadDocument(
            @Parameter(description = "Document file to upload", required = true)
            @RequestParam("file") MultipartFile file, Authentication authentication) {

        User user = (User) authentication.getPrincipal();
        DocumentResponseDto responseDto = documentService.uploadAndProcess(file, user);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.<DocumentResponseDto>builder()
                        .success(true)
                        .data(responseDto)
                        .message("Document uploaded and indexed successfully")
                        .timestamp(Instant.now())
                        .build());
    }

    @Operation(
            summary = "Upload and process multiple documents",
            description = "Uploads a batch of documents, parses, splits into chunks, and indexes all of them into the vector store."
    )
    @PostMapping(value = "/upload-multiple", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<List<DocumentResponseDto>>> uploadMultiple(
            @Parameter(description = "List of document files to upload", required = true)
            @RequestParam("files") List<MultipartFile> files,
            Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();

        List<DocumentResponseDto> response = documentService.uploadAndProcessMultiple(files, user);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.<List<DocumentResponseDto>>builder()
                        .message("Documents uploaded and indexed successfully")
                        .success(true)
                        .timestamp(Instant.now())
                        .data(response)
                        .build());
    }

    @Operation(
            summary = "Get all documents",
            description = "Retrieves metadata and indexing status for all documents currently uploaded in the system."
    )
    @GetMapping("/Admin")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<ApiResponse<List<DocumentResponseDto>>> getAllDocuments() {
        List<DocumentResponseDto> documents = documentService.getAllDocuments();
        return ResponseEntity.ok(ApiResponse.<List<DocumentResponseDto>>builder()
                .message("Documents retrieved successfully")
                .success(true)
                .timestamp(Instant.now())
                .data(documents)
                .build());
    }

    @Operation(
            summary = "Get all documents of user",
            description = "Retrieves metadata and indexing status for all documents currently uploaded in the system."
    )
    @GetMapping
    public ResponseEntity<ApiResponse<List<DocumentResponseDto>>> getAllDocumentsOfUser(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        List<DocumentResponseDto> documents = documentService.getAllDocumentsByUserId(user.getId());
        return ResponseEntity.ok(ApiResponse.<List<DocumentResponseDto>>builder()
                .message("Documents retrieved successfully")
                .success(true)
                .timestamp(Instant.now())
                .data(documents)
                .build());
    }

    @Operation(
            summary = "Delete a document by ID",
            description = "Deletes the document metadata and all associated vector embeddings from the vector store."
    )
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteDocumentById(
            @Parameter(description = "UUID of the document to delete", required = true)
            @PathVariable UUID id,
            Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        documentService.deleteById(id, user);
        return ResponseEntity.ok(ApiResponse.<Void>builder()
                .success(true)
                .message("Document and associated vectors deleted successfully")
                .timestamp(Instant.now())
                .build());
    }
}
