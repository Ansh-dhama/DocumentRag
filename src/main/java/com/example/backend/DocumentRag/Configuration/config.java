package com.example.backend.DocumentRag.Configuration;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.google.genai.GoogleGenAiChatModel;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class config {

    @Bean("googleAi")
    public ChatClient getGoogleChatClient(GoogleGenAiChatModel chatClient) {
        return ChatClient.builder(chatClient).build();
    }

    @Bean("openAi")
    public ChatClient getOpenAiChatClient(OpenAiChatModel chatClient) {
        return ChatClient.builder(chatClient).build();
    }

    @Bean
    public WebMvcConfigurer corsConfigurer(AppProperties appProperties) {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                var cors = appProperties.getCorsProperties();
                registry.addMapping("/**")
                        .allowedOriginPatterns(cors.getAllowedOrigins().split(","))
                        .allowedMethods(cors.getAllowedMethods().split(","))
                        .allowedHeaders(cors.getAllowedHeaders().split(","));
            }
        };
    }
}
