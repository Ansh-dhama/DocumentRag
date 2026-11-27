package com.example.backend.DocumentRag.Controller;

import com.example.backend.DocumentRag.Dto.ApiResponse;
import com.example.backend.DocumentRag.Dto.ChatRequestDto;
import com.example.backend.DocumentRag.Dto.ChatResponseDto;
import com.example.backend.DocumentRag.Dto.SerachRequestDto;
import com.example.backend.DocumentRag.Dto.SerachResultDto;
import com.example.backend.DocumentRag.Entity.User;
import com.example.backend.DocumentRag.Service.RagService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.nio.file.AccessDeniedException;
import java.time.Instant;

@RestController
@RequestMapping("/rag")
@RequiredArgsConstructor
@Tag(name = "RAG Operations", description = "Endpoints for semantic search, interactive Q&A, and streaming responses over indexed documents")
public class RagController {

    private final RagService ragService;

    @Operation(
            summary = "Perform semantic similarity search",
            description = "Searches for document chunks semantically similar to the given query, optionally scoped to a specific document."
    )
    @PostMapping("/search")
    public ResponseEntity<ApiResponse<SerachResultDto>> searchSimilarChunks(
            @Valid @RequestBody SerachRequestDto searchRequestDto , Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();
        SerachResultDto result = ragService.serachSimilarChunks(searchRequestDto , user);
        return ResponseEntity.ok(ApiResponse.<SerachResultDto>builder()
                .success(true)
                .message("Search completed successfully")
                .timestamp(Instant.now())
                .data(result)
                .build());
    }

    @Operation(
            summary = "Ask a question (RAG Chat)",
            description = "Retrieves relevant context from documents and generates an answer using an LLM, including citations and response time."
    )
    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<ChatResponseDto>> askQuestion(
            @Valid @RequestBody ChatRequestDto chatRequestDto,  Authentication authentication
    ) {
        User user = (User) authentication.getPrincipal();

        ChatResponseDto response = ragService.askQuestion(chatRequestDto ,user);
        return ResponseEntity.ok(ApiResponse.<ChatResponseDto>builder()
                .success(true)
                .message("Answer generated successfully")
                .timestamp(Instant.now())
                .data(response)
                .build());
    }

    @Operation(
            summary = "Ask a question with streaming response (SSE)",
            description = "Streams generated tokens in real-time as Server-Sent Events (SSE) using the RAG pipeline."
    )
    @PostMapping(value = "/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<String> streamQuestionAnswer(
            @Valid @RequestBody ChatRequestDto chatRequestDto , Authentication authentication
    ) throws AccessDeniedException {
        User user = (User) authentication.getPrincipal();

        return ragService.streamQuestionAnswer(chatRequestDto ,user);
    }
}
