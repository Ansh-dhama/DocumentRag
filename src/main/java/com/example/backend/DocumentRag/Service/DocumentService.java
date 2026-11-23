package com.example.backend.DocumentRag.Service;

import com.example.backend.DocumentRag.Dto.DocumentResponseDto;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

public interface DocumentService {

    DocumentResponseDto uploadAndProcess(MultipartFile file);

    List<DocumentResponseDto> uploadAndProcessMultiple(List<MultipartFile> files);

    List<DocumentResponseDto> getAllDocuments();

    void deleteById(UUID id);
}
