package com.example.backend.DocumentRag.Entity;


import com.example.backend.DocumentRag.Dto.MessegeType;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Entity
@Table(name = "chatMessage")
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;


    @ManyToOne
    @JoinColumn(name = "conversation_conversation_id", nullable = false)
    private Conversation conversation;

    @Column(nullable = false,columnDefinition = "TEXT")
    private String content;


    @Enumerated(EnumType.STRING)
    @Column(name = "messege_type" ,nullable = false)
    private MessegeType messegeType;

    @Column(nullable = false , updatable = false)
    private LocalDateTime createdAt;
}
