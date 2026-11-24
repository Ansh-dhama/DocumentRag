package com.example.backend.DocumentRag.ServiceImpl;

import com.example.backend.DocumentRag.Dto.DocumentResponseDto;
import com.example.backend.DocumentRag.Entity.DocumentMetadata;
import com.example.backend.DocumentRag.Entity.DocumentStatus;
import com.example.backend.DocumentRag.Entity.User;
import com.example.backend.DocumentRag.Exception.DocumentException;
import com.example.backend.DocumentRag.Exception.ResourseNotFoundException;
import com.example.backend.DocumentRag.Repo.DocumentMetadataRepo;
import com.example.backend.DocumentRag.Service.DocumentService;
import com.example.backend.DocumentRag.Service.IngestionService;
import com.example.backend.DocumentRag.Service.ParserService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DocumentServiceImpl implements DocumentService {

    private static final Logger logger = LoggerFactory.getLogger(DocumentServiceImpl.class);

    private final DocumentMetadataRepo documentMetadataRepo;
    private final ParserService parserService;
    private final IngestionService ingestionService;

    @Override
    @Transactional
    public DocumentResponseDto uploadAndProcess(MultipartFile file , User user) {

        logger.info("Starting upload and process for file: {}", file.getOriginalFilename());

        String fileName = file.getOriginalFilename() != null
                ? file.getOriginalFilename()
                : "document";

        String contentType = file.getContentType() != null
                ? file.getContentType()
                : "application/octet-stream";

        // STEP 1: Create metadata
        DocumentMetadata metadata = DocumentMetadata.builder()
                .filename(fileName)
                .contentType(contentType)
                .status(DocumentStatus.UPLOADING)
                .fileSize(file.getSize())
                .user(user)
                .build();

        // STEP 2: Save immediately and generate UUID
        metadata = documentMetadataRepo.saveAndFlush(metadata);

        // Verify generated ID
        if (metadata.getId() == null) {
            throw new IllegalStateException(
                    "Document ID was not generated"
            );
        }

        logger.info("Document metadata saved. ID: {}", metadata.getId());

        // STEP 3: Parse document
        List<Document> parsedDocs = parserService.parse(file);

        // STEP 4: Ingest document using generated ID
        int chunksCreated =
                ingestionService.ingest(metadata, parsedDocs);

        // STEP 5: Update total chunks
        metadata.setTotalChunks(chunksCreated);

        // STEP 6: Save final metadata
        DocumentMetadata savedMetadata =
                documentMetadataRepo.save(metadata);

        // STEP 7: Return response
        return DocumentResponseDto.builder()
                .uuid(savedMetadata.getId())
                .fileSize(file.getSize())
                .fileName(fileName)
                .chunkSize(chunksCreated)
                .documentStatus(savedMetadata.getStatus())
                .message("Document processed successfully")
                .build();
    }

    @Override
    public List<DocumentResponseDto> uploadAndProcessMultiple(List<MultipartFile> files , User user) {
        List<DocumentResponseDto> documentResponseDtos = new ArrayList<>();
        for(MultipartFile file : files){
            documentResponseDtos.add(uploadAndProcess(file , user));
        }

        return documentResponseDtos;
    }

    @Override
    public List<DocumentResponseDto> getAllDocuments() {
        List<DocumentMetadata> documentMetadata = documentMetadataRepo.findAllByOrderByCreationAtDesc();

        return documentMetadata.stream()
                .map(this::mapToDto)
                .toList();
    }

    @Override
    public List<DocumentResponseDto> getAllDocumentsByUserId(Long id) {
        List<DocumentMetadata> documentMetadata = documentMetadataRepo.findByUserIdOrderByCreationAtDesc(id);
        return documentMetadata.stream()
                .map(this::mapToDto)
                .toList();
    }

    @Override
    @Transactional
    public void deleteById(UUID id) {
        DocumentMetadata documentMetadata = documentMetadataRepo.findById(id)
                .orElseThrow(() -> new ResourseNotFoundException("Document not found with ID: " + id));

        try {
            documentMetadataRepo.delete(documentMetadata);
            logger.info("Deleted document metadata for ID: {}", id);
        } catch (Exception e) {
            logger.error("Failed to delete document with ID: {}", id, e);
            throw new DocumentException("Failed to delete document: " + e.getMessage(), e);
        }
    }

    private DocumentResponseDto mapToDto(DocumentMetadata documentMetadata) {
        return DocumentResponseDto.builder()
                .uuid(documentMetadata.getId())
                .fileName(documentMetadata.getFilename())
                .fileSize(documentMetadata.getFileSize())
                .documentStatus(documentMetadata.getStatus())
                .chunkSize(documentMetadata.getTotalChunks() != null ? documentMetadata.getTotalChunks() : 0)
                .message("Retrieved successfully")
                .build();
    }
}
