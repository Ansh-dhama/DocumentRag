package com.example.backend.DocumentRag.Configuration;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.ChatMemoryRepository;
import org.springframework.ai.chat.memory.MessageWindowChatMemory;
import org.springframework.ai.chat.memory.repository.jdbc.JdbcChatMemoryRepository;
import org.springframework.ai.google.genai.GoogleGenAiChatModel;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class config {


    @Bean("googleAi")
    public ChatClient getGoogleChatClient(GoogleGenAiChatModel chatClient, ChatMemory chatMemory) {
        MessageChatMemoryAdvisor advisor = MessageChatMemoryAdvisor.builder(chatMemory).build();
        return ChatClient.builder(chatClient)
                .defaultAdvisors(advisor)
                .build();
    }

    @Bean("openAi")
    public ChatClient getOpenAiChatClient(OpenAiChatModel chatClient, ChatMemory chatMemory) {
        MessageChatMemoryAdvisor advisor = MessageChatMemoryAdvisor.builder(chatMemory).build();
        return ChatClient.builder(chatClient)
                .defaultAdvisors(advisor)
                .build();
    }
}
