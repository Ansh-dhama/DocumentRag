package com.example.backend.DocumentRag.ServiceImpl;

import com.example.backend.DocumentRag.Configuration.AppProperties;
import com.example.backend.DocumentRag.Dto.ChatRequestDto;
import com.example.backend.DocumentRag.Dto.ChatResponseDto;
import com.example.backend.DocumentRag.Dto.CitationDto;
import com.example.backend.DocumentRag.Dto.SerachRequestDto;
import com.example.backend.DocumentRag.Dto.SerachResultDto;
import com.example.backend.DocumentRag.Entity.Conversation;
import com.example.backend.DocumentRag.Entity.User;
import com.example.backend.DocumentRag.Exception.DocumentException;
import com.example.backend.DocumentRag.Repo.ConversationRepo;
import com.example.backend.DocumentRag.Service.RagService;
import jakarta.validation.constraints.NotBlank;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.Filter;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class RagServiceImpl implements RagService {

    private static final Logger logger = LoggerFactory.getLogger(RagServiceImpl.class);
    private static final String NO_SOURCES_MARKER = "[[NO_SOURCES]]";

    private final ConversationRepo conversationRepo;
    private final AppProperties appProperties;
    private final VectorStore vectorStore;
    private final ChatClient chatClient;

    public RagServiceImpl(ConversationRepo conversationRepo,
                          AppProperties appProperties,
                          VectorStore vectorStore,
                          @Qualifier("openAi") ChatClient chatClient) {
        this.conversationRepo = conversationRepo;
        this.appProperties = appProperties;
        this.vectorStore = vectorStore;
        this.chatClient = chatClient;
    }

    @Override
    public SerachResultDto serachSimilarChunks(SerachRequestDto requestDto, User user) {
        List<Document> matchedDocs = retrivalRelevantDocuments(
                requestDto.getQuery(),
                requestDto.getSimilaritySearch(),
                requestDto.getDocumentId(),
                requestDto.getTopK(),
                user
        );

        List<CitationDto> citations = matchedDocs.stream()
                .map(this::mapToCitation)
                .toList();

        return SerachResultDto.builder()
                .matches(citations)
                .totalMatches(citations.size())
                .query(requestDto.getQuery())
                .build();
    }

    @Override
    public ChatResponseDto askQuestion(ChatRequestDto requestDto, User user) {
        long startTime = System.currentTimeMillis();
        logger.info("Processing query : {}", requestDto.getQuestion());

        List<Document> similarDocument = retrivalRelevantDocuments(
                requestDto.getQuestion(),
                requestDto.getMinSimilarity(),
                requestDto.getDocumentId(),
                requestDto.getTopK(),
                user
        );

        List<CitationDto> citationDtos = similarDocument.stream().map(this::mapToCitation).toList();

        String contextText = buildContextString(similarDocument);
        String systemPrompt = buildSystemPrompt(contextText, !similarDocument.isEmpty(), true);

        String conversationId = resolveConversationId(requestDto);
        ensureConversationAndUser(conversationId, user);

        String answer = chatClient.prompt()
                .system(systemPrompt)
                .user(requestDto.getQuestion())
                .advisors(adv -> adv.param(ChatMemory.CONVERSATION_ID, conversationId))
                .call()
                .content();

        long timeTaken = System.currentTimeMillis() - startTime;

        boolean noSourcesUsed = answer != null && answer.contains(NO_SOURCES_MARKER);
        if (answer != null) {
            answer = answer.replace(NO_SOURCES_MARKER, "").trim();
        }
        List<CitationDto> finalCitations = noSourcesUsed ? Collections.emptyList() : citationDtos;

        return ChatResponseDto.builder()
                .answer(answer)
                .citation(finalCitations)
                .conversationId(conversationId)
                .responseTime(timeTaken)
                .build();
    }

    @Override
    public Flux<String> streamQuestionAnswer(ChatRequestDto requestDto, User user) {
        logger.info("Processing query using stream: {}", requestDto.getQuestion());

        List<Document> similarDocument = retrivalRelevantDocuments(
                requestDto.getQuestion(),
                requestDto.getMinSimilarity(),
                requestDto.getDocumentId(),
                requestDto.getTopK(),
                user
        );

        String contextText = buildContextString(similarDocument);
        String systemPrompt = buildSystemPrompt(contextText, !similarDocument.isEmpty(), false);

        String conversationId = resolveConversationId(requestDto);
        ensureConversationAndUser(conversationId, user);

        return chatClient.prompt()
                .system(systemPrompt)
                .user(requestDto.getQuestion())
                .advisors(adv -> adv.param(ChatMemory.CONVERSATION_ID, conversationId))
                .stream()
                .content();
    }

    private String resolveConversationId(ChatRequestDto requestDto) {
        String requestedId = requestDto.getConversationId();
        return (requestedId != null && !requestedId.isBlank())
                ? requestedId.trim()
                : UUID.randomUUID().toString();
    }

    private void ensureConversationAndUser(String conversationId, User user) {
        Conversation existing = conversationRepo.findById(conversationId).orElse(null);
        if (existing != null) {
            if (!existing.getUser().getId().equals(user.getId())) {
                throw new AccessDeniedException("Access denied to conversation");
            }
            return;
        }
        LocalDateTime now = LocalDateTime.now();
        conversationRepo.save(Conversation.builder()
                .conversationId(conversationId)
                .user(user)
                .title("New conversation")
                .createdAt(now)
                .updatedAt(now)
                .build());
    }

    private String buildSystemPrompt(String contextText, boolean hasContext, boolean includeSourceMarker) {
        if (hasContext && contextText != null && !contextText.isBlank()) {
            String markerRule = includeSourceMarker
                    ? "\n- If the user message is purely a greeting or completely unrelated to the document context, append " + NO_SOURCES_MARKER + " at the very end."
                    : "";
            return String.format(
                    """
                    You are a helpful, concise AI assistant.
                    Answer naturally and directly using the retrieved document context below.

                    Document context:
                    ----------------
                    %s
                    ----------------

                    Rules:
                    - Keep answers clear, concise, and grounded in the context above when the question relates to the user's documents.
                    - Do not fabricate details from documents that aren't in the context.
                    - For greetings or general questions unrelated to the documents, reply naturally.%s
                    """,
                    contextText, markerRule);
        } else {
            return """
                    You are a helpful, concise AI assistant.
                    No matching document excerpts were retrieved for this query.
                    Rules:
                    - If the user is asking about their uploaded documents, briefly let them know no matching section was found.
                    - If it is a general question or greeting, answer naturally and concisely.
                    """;
        }
    }

    private String buildContextString(List<Document> similarDocument) {
        if (similarDocument.isEmpty()) return "";

        return similarDocument.stream()
                .map(doc -> {
                    String fileName = (String) doc.getMetadata().getOrDefault("filename", "unknown");
                    Object page = doc.getMetadata().getOrDefault("pageNumber",
                            doc.getMetadata().getOrDefault("page_number",
                                    doc.getMetadata().getOrDefault("pageIndex", "N/A")));
                    return String.format("[%s (Page %s)]:\n%s", fileName, page, doc.getText());
                })
                .collect(Collectors.joining("\n\n---\n\n"));
    }

    private CitationDto mapToCitation(Document doc) {
        Map<String, Object> metadata = doc.getMetadata();
        UUID id = null;
        Object docIdObj = metadata.get("documentId");
        if (docIdObj != null) {
            try {
                id = docIdObj instanceof UUID u ? u : UUID.fromString(docIdObj.toString());
            } catch (IllegalArgumentException e) {
                logger.warn("Could not parse UUID from documentId: {}", docIdObj);
            }
        }

        Integer chunkIndex = null;
        Object chunkIdxObj = metadata.get("chunkIndex");
        if (chunkIdxObj instanceof Number n) chunkIndex = n.intValue();

        Integer pageNumber = null;
        Object pageObj = metadata.get("pageNumber");
        if (pageObj == null) pageObj = metadata.get("page_number");
        if (pageObj == null) pageObj = metadata.get("pageIndex");
        if (pageObj instanceof Number n) pageNumber = n.intValue();

        Double score = doc.getScore();
        if (score == null && metadata.get("score") instanceof Number n) {
            score = 1.0 - n.doubleValue();
        } else if (score == null && metadata.get("distance") instanceof Number n) {
            score = 1.0 - n.doubleValue();
        }

        return CitationDto.builder()
                .documentId(id)
                .fileName((String) metadata.getOrDefault("filename", "Unknown"))
                .chunkIndex(chunkIndex)
                .pageNumber(pageNumber)
                .snippet(doc.getText())
                .similarityScore(score)
                .metaData(metadata)
                .build();
    }

    private List<Document> retrivalRelevantDocuments(
            @NotBlank(message = "Query could not be null") String query,
            Double similaritySearch,
            UUID documentId,
            Integer topK,
            User user) {

        if (user == null || user.getId() == null) {
            throw new AccessDeniedException("User authentication required for retrieval");
        }

        int effectiveTopk = (topK != null) ? topK : appProperties.getRagProperties().getTopK();
        double effectiveSimilarity = (similaritySearch != null)
                ? similaritySearch
                : appProperties.getRagProperties().getSimilarityThreshold();

        var searchRequestBuilder = SearchRequest.builder()
                .query(query)
                .topK(effectiveTopk);

        if (effectiveSimilarity > 0.0) {
            searchRequestBuilder.similarityThreshold(effectiveSimilarity);
        }

        FilterExpressionBuilder b = new FilterExpressionBuilder();
        Filter.Expression filterExpr;
        if (documentId != null) {
            filterExpr = b.and(
                    b.eq("documentId", documentId.toString()),
                    b.eq("userId", user.getId())
            ).build();
        } else {
            filterExpr = b.eq("userId", user.getId()).build();
        }
        searchRequestBuilder.filterExpression(filterExpr);

        logger.info("Searching vectors – userId={}, documentId={}, topK={}, threshold={}",
                user.getId(), documentId, effectiveTopk, effectiveSimilarity);

        try {
            List<Document> documents = vectorStore.similaritySearch(searchRequestBuilder.build());
            logger.info("Retrieved {} documents", documents.size());
            return documents;
        } catch (Exception ex) {
            logger.error("Similarity search failed – userId={}, query='{}': {}",
                    user.getId(), query, ex.getMessage(), ex);
            throw new DocumentException("Failed to retrieve relevant documents: " + ex.getMessage(), ex);
        }
    }
}
