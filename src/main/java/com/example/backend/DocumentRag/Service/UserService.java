package com.example.backend.DocumentRag.Service;

import com.example.backend.DocumentRag.Dto.UserCreateDto;
import com.example.backend.DocumentRag.Dto.UserRequestDto;
import com.example.backend.DocumentRag.Entity.User;

import javax.swing.text.html.Option;
import java.util.Optional;

public interface UserService {
     public void createUser(UserRequestDto user);
     public void updateUser(User user);
     public void deleteUser(Long id);
     public Optional<User> getUserByUsername(String username);
     public Optional<User> getUserByEmail(String email);
     public User save(User user);
}
