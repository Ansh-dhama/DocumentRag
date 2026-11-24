package com.example.backend.DocumentRag.Repo;

import com.example.backend.DocumentRag.Entity.DocumentMetadata;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface DocumentMetadataRepo extends JpaRepository<DocumentMetadata, UUID> {

    List<DocumentMetadata> findAllByOrderByCreationAtDesc();

    List<DocumentMetadata> findByUserIdOrderByCreationAtDesc(Long userId);
}
