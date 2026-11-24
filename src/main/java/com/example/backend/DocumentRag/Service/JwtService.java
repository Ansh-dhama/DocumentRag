package com.example.backend.DocumentRag.Service;

import com.example.backend.DocumentRag.Entity.User;
import org.springframework.security.core.userdetails.UserDetails;

public interface JwtService {
    String generateToken(User user);
    String getUsernameFromToken(String token);

    boolean isTokenValid(String authToken, UserDetails userDetails);
}
