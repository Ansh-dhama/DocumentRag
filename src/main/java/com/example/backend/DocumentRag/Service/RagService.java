package com.example.backend.DocumentRag.Service;

import com.example.backend.DocumentRag.Dto.ChatRequestDto;
import com.example.backend.DocumentRag.Dto.ChatResponseDto;
import com.example.backend.DocumentRag.Dto.SerachRequestDto;
import com.example.backend.DocumentRag.Dto.SerachResultDto;
import com.example.backend.DocumentRag.Entity.User;
import reactor.core.publisher.Flux;

import java.nio.file.AccessDeniedException;

public interface RagService {
      SerachResultDto serachSimilarChunks(SerachRequestDto serachRequestDto , User user);
      ChatResponseDto askQuestion(ChatRequestDto requestDto, User user);
      Flux<String> streamQuestionAnswer(ChatRequestDto requestDto,User user) throws AccessDeniedException;
}
