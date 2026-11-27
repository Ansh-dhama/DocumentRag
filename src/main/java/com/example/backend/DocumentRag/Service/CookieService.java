package com.example.backend.DocumentRag.Service;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public interface CookieService {
    public void attackAccessToken(HttpServletResponse response, String accessToken,long expiresIn);
    public void detachAccessToken(HttpServletResponse response);

}
