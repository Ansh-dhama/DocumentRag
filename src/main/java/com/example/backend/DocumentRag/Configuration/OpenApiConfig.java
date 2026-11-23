package com.example.backend.DocumentRag.Configuration;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

import static org.apache.poi.sl.usermodel.PresetColor.Info;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI documentRagOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Document RAG API")
                        .description("REST API documentation for Document Retrieval-Augmented Generation (RAG) backend service. " +
                                "Supports uploading, parsing, chunking, vector indexing documents, as well as semantic search and interactive chat.")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("Document RAG Support")
                                .email("support@documentrag.example.com"))
                        .license(new License()
                                .name("Apache 2.0")
                                .url("https://www.apache.org/licenses/LICENSE-2.0")))
                .servers(List.of(
                        new Server().url("/").description("Default Server")
                ));
    }
}
