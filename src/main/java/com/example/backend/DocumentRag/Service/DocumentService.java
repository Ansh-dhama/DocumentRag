package com.example.backend.DocumentRag.Service;

import com.example.backend.DocumentRag.Dto.DocumentResponseDto;
import com.example.backend.DocumentRag.Entity.User;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

public interface DocumentService {

    DocumentResponseDto uploadAndProcess(MultipartFile file, User user);

    List<DocumentResponseDto> uploadAndProcessMultiple(List<MultipartFile> files, User user);

    List<DocumentResponseDto> getAllDocuments();

    List<DocumentResponseDto> getAllDocumentsByUserId(Long id);

    void deleteById(UUID id, User user);
}
