package com.example.backend.DocumentRag.Service;

import com.example.backend.DocumentRag.Dto.ChatRequestDto;
import com.example.backend.DocumentRag.Dto.ChatResponseDto;
import com.example.backend.DocumentRag.Dto.SerachRequestDto;
import com.example.backend.DocumentRag.Dto.SerachResultDto;
import reactor.core.publisher.Flux;

public interface RagService {
      SerachResultDto serachSimilarChunks(SerachRequestDto serachRequestDto);
      ChatResponseDto askQuestion(ChatRequestDto requestDto);
      Flux<String> streamQuestionAnswer(ChatRequestDto requestDto);
}
