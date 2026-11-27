package com.example.backend.DocumentRag.ServiceImpl;

import com.example.backend.DocumentRag.Dto.LoginResponseDto;
import com.example.backend.DocumentRag.Entity.User;
import com.example.backend.DocumentRag.Service.GoogleAuthService;
import com.example.backend.DocumentRag.Service.JwtService;
import com.example.backend.DocumentRag.Service.UserService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class GoogleAuthServiceImpl implements GoogleAuthService {

    private static final Logger logger = LoggerFactory.getLogger(GoogleAuthServiceImpl.class);
    private static final String GOOGLE_JWKS_URI = "https://www.googleapis.com/oauth2/v3/certs";

    private final UserService userService;
    private final JwtService jwtService;
    private final String googleClientId;
    private final JwtDecoder googleJwtDecoder;

    public GoogleAuthServiceImpl(
            UserService userService,
            JwtService jwtService,
            @Value("${spring.security.oauth2.client.registration.google.client-id}") String googleClientId
    ) {
        this.userService = userService;
        this.jwtService = jwtService;
        this.googleClientId = googleClientId;
        this.googleJwtDecoder = NimbusJwtDecoder.withJwkSetUri(GOOGLE_JWKS_URI).build();
    }

    @Override
    public LoginResponseDto authenticateWithGoogle(String idToken) {
        Jwt jwt;
        try {
            jwt = googleJwtDecoder.decode(idToken);
        } catch (JwtException ex) {
            logger.warn("Google ID token verification failed: {}", ex.getMessage());
            throw new BadCredentialsException("Invalid or expired Google ID token");
        }

        String issuer = jwt.getIssuer() != null ? jwt.getIssuer().toString() : "";
        if (!"https://accounts.google.com".equals(issuer) && !"accounts.google.com".equals(issuer)) {
            throw new BadCredentialsException("Invalid Google token issuer");
        }

        List<String> audience = jwt.getAudience();
        if (audience == null || !audience.contains(googleClientId)) {
            throw new BadCredentialsException("Google token audience mismatch");
        }

        String email = jwt.getClaimAsString("email");
        Boolean emailVerified = jwt.getClaim("email_verified");
        String name = jwt.getClaimAsString("name");

        if (email == null || email.isBlank() || !Boolean.TRUE.equals(emailVerified)) {
            throw new BadCredentialsException("Google email is not verified");
        }

        User user = userService.getUserByEmail(email).orElseGet(() -> {
            String uniqueUsername = generateUniqueUsername(name, email);
            User newUser = User.builder()
                    .email(email)
                    .username(uniqueUsername)
                    .build();
            logger.info("Registering new Google user: {}", uniqueUsername);
            return userService.save(newUser);
        });

        String token = jwtService.generateToken(user);
        return LoginResponseDto.builder()
                .token(token)
                .username(user.getUsername())
                .email(user.getEmail())
                .build();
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
