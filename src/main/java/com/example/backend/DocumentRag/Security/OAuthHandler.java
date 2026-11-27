package com.example.backend.DocumentRag.Security;

import com.example.backend.DocumentRag.Entity.User;
import com.example.backend.DocumentRag.Service.CookieService;
import com.example.backend.DocumentRag.Service.UserService;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OAuthHandler implements AuthenticationSuccessHandler {

    private static final Logger logger = LoggerFactory.getLogger(OAuthHandler.class);
    private final UserService userService;
    private final JwtServiceImpl jwtService;
    private final CookieService cookieService;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication) throws IOException, ServletException {
        var oAuth2User = (OAuth2User) authentication.getPrincipal();

        String registrationId = "unknown";
        if (authentication instanceof OAuth2AuthenticationToken token) {
            registrationId = token.getAuthorizedClientRegistrationId();
        }

        User user;
        switch (registrationId) {
            case "google" -> {
                String email = oAuth2User.getAttribute("email");
                String name = oAuth2User.getAttribute("name");
                Boolean emailVerified = oAuth2User.getAttribute("email_verified");

                if (email == null || !Boolean.TRUE.equals(emailVerified)) {
                    throw new RuntimeException("Google email is not verified");
                }

                user = userService.getUserByEmail(email).orElseGet(() -> {
                    String uniqueUsername = generateUniqueUsername(name, email);
                    User newUser = User.builder()
                            .email(email)
                            .username(uniqueUsername)
                            .build();
                    logger.info("New Google user registered: {}", uniqueUsername);
                    return userService.save(newUser);
                });
            }
            default -> throw new RuntimeException("Invalid registration id: " + registrationId);
        }

        String token = jwtService.generateToken(user);
        cookieService.attackAccessToken(response, token, jwtService.getExpirationTime());
        response.sendRedirect("http://localhost:5173/oauth2/callback?token=" + URLEncoder.encode(token, StandardCharsets.UTF_8));
        logger.info("Google OAuth login succeeded for user: {}", user.getUsername());
    }

    private String generateUniqueUsername(String name, String email) {
        String base = (name != null && !name.isBlank())
                ? name.trim().replaceAll("\\s+", "_")
                : email.substring(0, email.indexOf('@'));
        if (userService.getUserByUsername(base).isEmpty()) {
            return base;
        }
        return base + "_" + UUID.randomUUID().toString().substring(0, 6);
    }
}
