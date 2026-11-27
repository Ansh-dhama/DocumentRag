package com.example.backend.DocumentRag.Configuration;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "app")
@Getter
@Setter
public class AppProperties {
    private RagProperties ragProperties = new RagProperties();
    private CorsProperties corsProperties = new CorsProperties();

    public RagProperties getRag() {
        return ragProperties;
    }

    public void setRag(RagProperties rag) {
        this.ragProperties = rag;
    }

    public CorsProperties getCors() {
        return corsProperties;
    }

    public void setCors(CorsProperties cors) {
        this.corsProperties = cors;
    }

    @Getter
    @Setter
    @AllArgsConstructor
    @NoArgsConstructor
    public static class CorsProperties {
        private String allowedOrigins = "http://localhost:5173";
        private String allowedMethods = "GET,POST,PUT,DELETE,OPTIONS";
        private String allowedHeaders = "*";
        private String exposedHeaders = "*";
    }

    @Getter
    @Setter
    @AllArgsConstructor
    @NoArgsConstructor
    public static class RagProperties {
        private int chunkSize = 600;
        private int chunkOverlap = 100;
        private int minChunkSizeChar = 350;
        private int minChunkLenToEmbed = 5;
        private int maxNumChunks = 10000;
        private int topK = 5;
        private double similarityThreshold = 0;
    }
}
