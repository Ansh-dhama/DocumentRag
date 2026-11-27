package com.example.backend.DocumentRag.ServiceImpl;

import com.example.backend.DocumentRag.Configuration.AppProperties;
import com.example.backend.DocumentRag.Entity.DocumentMetadata;
import com.example.backend.DocumentRag.Entity.DocumentStatus;
import com.example.backend.DocumentRag.Exception.DocumentException;
import com.example.backend.DocumentRag.Repo.DocumentMetadataRepo;
import com.example.backend.DocumentRag.Service.IngestionService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class IngestionServiceImpl implements IngestionService {
    private static final Logger logger = LoggerFactory.getLogger(IngestionServiceImpl.class);
    private final VectorStore vectorStore;
    private final DocumentMetadataRepo documentMetadataRepo;
    private final AppProperties appProperties;

    @Override
    public int ingest(DocumentMetadata documentMetadata, List<Document> parseDocs) {
        logger.info("Ingestion started {}", documentMetadata.getId());

        try {
            documentMetadata.setStatus(DocumentStatus.PROCESSING);
            documentMetadata.setTotalPages(parseDocs.size());
            documentMetadataRepo.save(documentMetadata);

            TokenTextSplitter splitter = TokenTextSplitter.builder()
                    .withChunkSize(appProperties.getRagProperties().getChunkSize())
                    .withMinChunkSizeChars(
                            appProperties.getRagProperties().getMinChunkSizeChar())
                    .withMinChunkLengthToEmbed(
                            appProperties.getRagProperties().getMinChunkLenToEmbed())
                    .withMaxNumChunks(
                            appProperties.getRagProperties().getMaxNumChunks())
                    .build();

            List<Document> chunks = splitter.split(parseDocs);

            if (chunks.isEmpty()) {
                throw new DocumentException("Document appears to be empty or unreadable");
            }

            List<Document> enrichedChunks = new ArrayList<>();

            for (int i = 0; i < chunks.size(); i++) {
                Document document = chunks.get(i);
                if (document.getText() == null || document.getText().isBlank()) {
                    continue;
                }
                Map<String, Object> map = new HashMap<>();

                document.getMetadata().forEach((key, value) -> {
                    if (key != null && value != null) {
                        map.put(key, value);
                    }
                });
                if (documentMetadata.getId() == null) {
                    throw new IllegalStateException(
                            "Document metadata ID is null. Save metadata before ingestion."
                    );
                }
                map.put("documentId", documentMetadata.getId().toString());
                map.put("filename", documentMetadata.getFilename());
                map.put("contentType", documentMetadata.getContentType());
                map.put("chunkIndex", enrichedChunks.size());
                map.put("userId", documentMetadata.getUser().getId());
                Document enrichedDocument = new Document(document.getText(), map);

                enrichedChunks.add(enrichedDocument);
            }

            if (enrichedChunks.isEmpty()) {
                throw new DocumentException("Document contains no extractable text");
            }

            logger.info("Writing {} vector chunks to PGVector", enrichedChunks.size());

            vectorStore.add(enrichedChunks);

            documentMetadata.setStatus(DocumentStatus.INDEXED);
            documentMetadata.setTotalChunks(enrichedChunks.size());
            documentMetadata.setError(null);
            documentMetadataRepo.save(documentMetadata);

            return enrichedChunks.size();
        } catch (DocumentException e) {
            documentMetadata.setStatus(DocumentStatus.FAILED);
            documentMetadata.setError(e.getMessage());
            documentMetadataRepo.save(documentMetadata);
            throw e;
        } catch (Exception e) {
            logger.error("Document ingestion failed for ID: {}", documentMetadata.getId(), e);

            documentMetadata.setStatus(DocumentStatus.FAILED);
            documentMetadata.setError("Document indexing failed: " + e.getMessage());
            documentMetadataRepo.save(documentMetadata);

            throw new DocumentException("Failed to index document: " + e.getMessage(), e);
        }
    }
}
