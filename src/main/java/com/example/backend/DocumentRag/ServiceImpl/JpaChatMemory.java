package com.example.backend.DocumentRag.ServiceImpl;

import com.example.backend.DocumentRag.Dto.MessegeType;
import com.example.backend.DocumentRag.Entity.ChatMessage;
import com.example.backend.DocumentRag.Entity.Conversation;
import com.example.backend.DocumentRag.Repo.ChatMessageRepo;
import com.example.backend.DocumentRag.Repo.ConversationRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class JpaChatMemory implements ChatMemory {
    private static final int MAX_MESSAGES = 10;
    private final ChatMessageRepo chatMessageRepo;
    private final ConversationRepo conversationRepo;

    @Override
    @Transactional
    public void add(String conversationId, List<Message> messages) {
        if (messages == null || messages.isEmpty()) return;

        Conversation conversation = conversationRepo.findById(conversationId).orElse(null);
        if (conversation == null) return;

        LocalDateTime baseTime = LocalDateTime.now();
        for (int i = 0; i < messages.size(); i++) {
            Message message = messages.get(i);
            MessegeType type = switch (message.getMessageType()) {
                case USER -> MessegeType.USER;
                case ASSISTANT -> MessegeType.ASSISTANT;
                case SYSTEM -> MessegeType.SYSTEM;
                default -> MessegeType.USER;
            };

            String content = message.getText() != null ? message.getText() : "";
            ChatMessage chatMessage = ChatMessage.builder()
                    .conversation(conversation)
                    .content(content)
                    .messegeType(type)
                    .createdAt(baseTime.plusNanos(i * 1000L))
                    .build();
            chatMessageRepo.save(chatMessage);
        }
        conversation.setUpdatedAt(LocalDateTime.now());
        conversationRepo.save(conversation);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Message> get(String conversationId) {
        List<ChatMessage> recent = chatMessageRepo
                .findByConversation_ConversationIdOrderByCreatedAtDesc(
                        conversationId, Pageable.ofSize(MAX_MESSAGES));

        if (recent.isEmpty()) {
            return Collections.emptyList();
        }
        List<ChatMessage> chronological = new ArrayList<>(recent);
        Collections.reverse(chronological);

        List<Message> messages = new ArrayList<>(chronological.size());
        for (ChatMessage chatMessage : chronological) {
            switch (chatMessage.getMessegeType()) {
                case USER -> messages.add(new UserMessage(chatMessage.getContent()));
                case ASSISTANT -> messages.add(new AssistantMessage(chatMessage.getContent()));
                case SYSTEM -> messages.add(new SystemMessage(chatMessage.getContent()));
            }
        }
        return messages;
    }

    @Override
    @Transactional
    public void clear(String conversationId) {
        chatMessageRepo.deleteByConversation_ConversationId(conversationId);
    }
}
