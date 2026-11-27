package com.example.backend.DocumentRag.Service;

import com.example.backend.DocumentRag.Dto.LoginResponseDto;

public interface GoogleAuthService {
    LoginResponseDto authenticateWithGoogle(String idToken);
}
