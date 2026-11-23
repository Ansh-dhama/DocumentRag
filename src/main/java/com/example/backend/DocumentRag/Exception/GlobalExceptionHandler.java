package com.example.backend.DocumentRag.Exception;

import com.example.backend.DocumentRag.Dto.ApiResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.retry.NonTransientAiException;
import org.springframework.ai.retry.TransientAiException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger logger = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(value = ResourseNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleException(ResourseNotFoundException e) {
        logger.warn("Resource not found: {}", e.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.<Void>builder()
                .data(null)
                .message(e.getMessage())
                .success(false)
                .timestamp(Instant.now())
                .build());
    }

    @ExceptionHandler(value = DocumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleProcessingError(DocumentException e) {
        logger.warn("Document processing error: {}", e.getMessage());
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY).body(ApiResponse.<Void>builder()
                .data(null)
                .message("Document processing error: " + e.getMessage())
                .success(false)
                .timestamp(Instant.now())
                .build());
    }

    @ExceptionHandler(value = MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiResponse<Void>> handleMaxUploadSizeError(MaxUploadSizeExceededException e) {
        logger.warn("Document size exceeded: {}", e.getMessage());
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).body(ApiResponse.<Void>builder()
                .data(null)
                .message("File size exceeds limit: " + e.getMessage())
                .success(false)
                .timestamp(Instant.now())
                .build());
    }

    @ExceptionHandler(value = MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Map<String, String>>> handleMethodArgumentNotValid(MethodArgumentNotValidException e) {
        Map<String, String> errors = new HashMap<>();
        for (FieldError fieldError : e.getBindingResult().getFieldErrors()) {
            errors.put(fieldError.getField(), fieldError.getDefaultMessage());
        }
        logger.warn("Validation failed: {}", errors);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.<Map<String, String>>builder()
                .message("Validation failed")
                .success(false)
                .data(errors)
                .timestamp(Instant.now())
                .build());
    }

    @ExceptionHandler(value = IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalArgumentError(IllegalArgumentException e) {
        logger.warn("Illegal argument: {}", e.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.<Void>builder()
                .data(null)
                .message(e.getMessage())
                .success(false)
                .timestamp(Instant.now())
                .build());
    }

    // Temporary AI provider failure: 503
    @ExceptionHandler(TransientAiException.class)
    public ResponseEntity<ApiResponse<Void>> handleTransientAiException(TransientAiException e) {
        logger.error("Temporary AI model failure: {}", e.getMessage(), e);
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(ApiResponse.<Void>builder()
                        .data(null)
                        .message("AI service is temporarily unavailable. Please try again later.")
                        .success(false)
                        .timestamp(Instant.now())
                        .build());
    }

    // Non-recoverable AI provider failure: 502
    @ExceptionHandler(NonTransientAiException.class)
    public ResponseEntity<ApiResponse<Void>> handleNonTransientAiException(NonTransientAiException e) {
        logger.error("Non-transient AI model failure: {}", e.getMessage(), e);
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(ApiResponse.<Void>builder()
                        .data(null)
                        .message("AI service failed to process your request.")
                        .success(false)
                        .timestamp(Instant.now())
                        .build());
    }

    @ExceptionHandler(value = Exception.class)
    public ResponseEntity<ApiResponse<Void>> generalException(Exception e) {
        logger.error("Internal server error: ", e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(ApiResponse.<Void>builder()
                .data(null)
                .message(e.getMessage() != null ? e.getMessage() : "An unexpected error occurred")
                .success(false)
                .timestamp(Instant.now())
                .build());
    }
}
