package com.example.backend.DocumentRag.Controller;

import com.example.backend.DocumentRag.Dto.ApiResponse;
import com.example.backend.DocumentRag.Dto.LoginRequestDto;
import com.example.backend.DocumentRag.Dto.LoginResponseDto;
import com.example.backend.DocumentRag.Dto.UserRequestDto;
import com.example.backend.DocumentRag.Entity.User;
import com.example.backend.DocumentRag.Service.JwtService;
import com.example.backend.DocumentRag.Service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private UserService userService;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private AuthenticationManager authenticationManager;

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponseDto>> login(@RequestBody LoginRequestDto loginRequestDto) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequestDto.getUsername(),
                        loginRequestDto.getPassword()
                )
        );

        User user = (User) authentication.getPrincipal();
        String token = jwtService.generateToken(user);
        LoginResponseDto loginResponseDto = LoginResponseDto.builder()
                .email(user.getEmail())
                .token(token)
                .username(user.getUsername())
                .build();

        return ResponseEntity.ok(ApiResponse.<LoginResponseDto>builder()
                .success(true)
                .message("User logged in successfully!")
                .data(loginResponseDto)
                .timestamp(Instant.now())
                .build());
    }

    @PostMapping("/register")
    public ResponseEntity<Void> register(@RequestBody UserRequestDto userDto) {
        userService.createUser(userDto);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }
}
