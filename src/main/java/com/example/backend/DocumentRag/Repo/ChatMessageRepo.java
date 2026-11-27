package com.example.backend.DocumentRag.Repo;

import com.example.backend.DocumentRag.Entity.ChatMessage;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;


import java.util.List;

public interface ChatMessageRepo extends JpaRepository<ChatMessage,String> {
    List<ChatMessage> findByConversation_ConversationIdOrderByCreatedAtDesc(String conversationId, Pageable pageable);
    void deleteByConversation_ConversationId(String conversationId);
}
