package com.example.backend.DocumentRag.Repo;

import com.example.backend.DocumentRag.Entity.Conversation;
import com.example.backend.DocumentRag.Entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ConversationRepo extends JpaRepository<Conversation, String> {
    List<Conversation> findByConversationIdOrderByCreatedAtDesc(String conversationId);
    List<Conversation> findByUserOrderByUpdatedAtDesc(User user);
    Optional<Conversation> findByConversationIdAndUserOrderByCreatedAtDesc(String conversationId, User user);
    void deleteByConversationIdAndUser(String conversationId, User user);

    Optional<Conversation> findByConversationIdAndUser(String conversationId, User user);
}
