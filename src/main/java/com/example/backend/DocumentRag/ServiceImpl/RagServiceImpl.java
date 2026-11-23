package com.example.backend.DocumentRag.ServiceImpl;

import com.example.backend.DocumentRag.Configuration.AppProperties;
import com.example.backend.DocumentRag.Dto.*;
import com.example.backend.DocumentRag.Service.RagService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import javax.print.Doc;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class RagServiceImpl implements RagService {

    private AppProperties appProperties;
    private VectorStore vectorStore;
    private ChatClient chatClient;
    Logger logger = LoggerFactory.getLogger(RagServiceImpl.class);

    public RagServiceImpl(AppProperties appProperties , VectorStore vectorStore , @Qualifier("googleAi") ChatClient chatClient ) {
        this.appProperties = appProperties;
        this.vectorStore = vectorStore;
        this.chatClient = chatClient;
    }
    @Override
    public SerachResultDto serachSimilarChunks(SerachRequestDto requestDto) {
        
      List<Document> matchedDocs =   retrivalRelevantDocuments(
                requestDto.getQuery(),
                requestDto.getSimilaritySearch(),
                requestDto.getDocumentId(),
                requestDto.getTopK()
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
    public ChatResponseDto askQuestion(ChatRequestDto requestDto) {
        long startTime = System.currentTimeMillis();
        logger.info("Processing query : {}",requestDto.getQuestion());

        List<Document> similarDocument = this.retrivalRelevantDocuments(requestDto.getQuestion(),requestDto.getMinSimilarity(),requestDto.getDocumentId(),requestDto.getTopK());

        List<CitationDto> citationDtos = similarDocument.stream().map(this::mapToCitation).toList();

        String contextText  = buildContextString(similarDocument);

        String prompt  = buildPrompt(requestDto.getQuestion(),contextText);

        String answer = chatClient.prompt().user(prompt).call().content();
        long timeTaken = System.currentTimeMillis() -  startTime;

        return ChatResponseDto.builder()
                .answer(answer)
                .citation(citationDtos)
                .conversationId(requestDto.getConversationId() != null ? requestDto.getConversationId() :  UUID.randomUUID().toString())
                .responseTime(timeTaken)
                .build();
    }

    @Override
    public Flux<String> streamQuestionAnswer(ChatRequestDto requestDto) {
        logger.info("Processing query  using stream: {}",requestDto.getQuestion());

        List<Document> similarDocument = this.retrivalRelevantDocuments(requestDto.getQuestion(),requestDto.getMinSimilarity(),requestDto.getDocumentId(),requestDto.getTopK());

        List<CitationDto> citationDtos = similarDocument.stream().map(this::mapToCitation).toList();

        String contextText  = buildContextString(similarDocument);

        String prompt  = buildPrompt(requestDto.getQuestion(),contextText);

        return chatClient.prompt().user(prompt).stream().content();

    }

    private String buildPrompt(@NotNull(message = "pls ask the question") String question, String contextText) {
          if(contextText != null && !contextText.isBlank()) {
              return String.format(
                      """
                      Document context:
                      ----------------
                      %s
                      
                      ----------------
                      
                      user messege /Question: %s
                      
                      Instruction: 
                      -If the user question rerelates to the document context above prioritize answering using that context
                      -if the user is asking a general question , greeting or discussing topics beyond the document context  respond helpfully and convertionally using your general knowledge while weving in relevant document if applicable       
         
                      """
              ,contextText,question);
          }
          else{
              return String.format(
                      """
                                 user messege /Question: %s
                      
                      Instruction: 
                     -if the user is asking a general question , greeting or discussing topics beyond the document context  respond helpfully and convertionally using your general knowledge while weving in relevant document if applicable       

                              """,question);

          }
    }

    private String buildContextString(List<Document> similarDocument) {
        if(similarDocument.isEmpty()) return "";

        return similarDocument.stream()
                .map(doc->{
                    String fileName = (String) doc.getMetadata().getOrDefault("filename","unknow");
                    Object page = doc.getMetadata().getOrDefault("pageNumber","N/A");

                    return String.format("%s (%d)",fileName,page,doc.getText());
                })
                .collect(Collectors.joining("\n\n--\n\n"));
    }


    private CitationDto mapToCitation(Document doc) {
        Map<String, Object> metadata = doc.getMetadata();
        UUID id = null;

        if (metadata.get("documentId") != null) {
                  try {
            id = UUID.fromString((String) metadata.get("documentId"));
             }catch (IllegalArgumentException e){

                  }
        }

        Integer chunkIndex = null;
        if(metadata.get("chunkIndex") instanceof Number n ) {
            try {
                chunkIndex = n.intValue();
            }catch (IllegalArgumentException e){

            }
        }

        Integer pageIndex = null;
        if(metadata.get("pageIndex") instanceof Number n ) {
            try {
                pageIndex = n.intValue();
            }
            catch (IllegalArgumentException e){

            }
        }

        Double score = null;
        if(metadata.get("score") instanceof Number n) {
           score = 1.0 - n.doubleValue();
        }

        return CitationDto.builder()
                .documentId(id)
                .fileName((String) metadata.getOrDefault("filename","Unknown"))
                .chunkIndex(chunkIndex)
                .pageNumber(pageIndex)
                .snippet(doc.getText())
                .similarityScore(score)
                .metaData(metadata).build();
        
    }

    private List<Document> retrivalRelevantDocuments(@NotBlank(message = "Query could not be null") String query, Double similaritySearch, UUID documentId, Integer topK) {

        int effectiveTopk= (topK != null) ? topK : appProperties.getRagProperties().getTopK();
        double effectiveSimilarity =  (similaritySearch != null) ? similaritySearch.intValue() : appProperties.getRagProperties().getSimilarityThreshold();

        var serachRequest = SearchRequest.builder()
                .query(query)
                .topK(effectiveTopk);

        if(effectiveSimilarity > 0.0){
            serachRequest.similarityThreshold(effectiveSimilarity);
                }
        if(documentId != null){
            FilterExpressionBuilder builder = new FilterExpressionBuilder();
            serachRequest.filterExpression(builder.eq("documentId",documentId.toString()).build());
        }
        try {
            List<Document> documents  =vectorStore.similaritySearch(serachRequest.build());
            logger.info("Retrieved {} documents",documents.size());
            return documents;
        } catch (Exception ex) {
            logger.error("Similarity search failed",ex);
            return Collections.emptyList();
        }

    }
}
