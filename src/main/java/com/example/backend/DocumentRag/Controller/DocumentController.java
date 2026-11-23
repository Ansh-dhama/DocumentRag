package com.example.backend.DocumentRag.Controller;


import com.example.backend.DocumentRag.Dto.ApiResponse;
import com.example.backend.DocumentRag.Dto.DocumentResponseDto;
import com.example.backend.DocumentRag.Service.DocumentService;
import io.swagger.v3.oas.annotations.Operation;
import jdk.javadoc.doclet.Reporter;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/document")
@RequiredArgsConstructor
public class DocumentController {
    private final DocumentService documentService;



    @PostMapping("/upload")
    public ResponseEntity<ApiResponse> uploadDocument(@RequestParam("file") MultipartFile file) {
          DocumentResponseDto responseDto =  documentService.uploadAndProcess(file);
          return
                  ResponseEntity.status(HttpStatus.CREATED)
                          .body(ApiResponse.<DocumentResponseDto>builder()
                                  .success(true)
                                  .data(responseDto)
                                  .message("Document uploaded and indexed succesfully")
                                  .build()
                          ) ;
    }


    @PostMapping("upload-multiple")
    public ResponseEntity<ApiResponse<List<DocumentResponseDto>>> uploadMultiple(
            @RequestParam("files")
            List<MultipartFile> files
    ){
        List<DocumentResponseDto> response = documentService.uploadAndProcessMultiple(files);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(
                        ApiResponse.<List<DocumentResponseDto>>builder()
                                .message("Document upload suceesfully")
                                .success(true)
                                .timestamp(Instant.now())
                                .data(response)
                                .build()
                );
    }

    @GetMapping()
    public ResponseEntity<ApiResponse<List<DocumentResponseDto>>> getAllDocuments(){
        List<DocumentResponseDto>  documents = documentService.getAllDocuments();
        return ResponseEntity.ok(   ApiResponse.<List<DocumentResponseDto>>builder()
                .message("Document upload suceesfully")
                .success(true)
                .timestamp(Instant.now())
                .data(documents)
                .build()
        );
    }
}
