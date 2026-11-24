package com.example.backend.DocumentRag.ServiceImpl;

import com.example.backend.DocumentRag.Dto.Role;
import com.example.backend.DocumentRag.Dto.UserCreateDto;
import com.example.backend.DocumentRag.Dto.UserRequestDto;
import com.example.backend.DocumentRag.Entity.User;
import com.example.backend.DocumentRag.Repo.UserRepo;
import com.example.backend.DocumentRag.Service.UserService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import javax.swing.text.html.Option;
import java.util.Optional;


@Service
public class UserServiceImpl implements UserService {
   private UserRepo userRepo;
   private PasswordEncoder passwordEncoder;

   UserServiceImpl(UserRepo userRepo, PasswordEncoder passwordEncoder) {
       this.userRepo = userRepo;
       this.passwordEncoder = passwordEncoder;
   }
    @Override
    public void createUser(UserRequestDto user) {
        User userEntity = new User();
        userEntity.setEmail(user.getEmail());
        userEntity.setUsername(user.getUsername());
        userEntity.setPassword(passwordEncoder.encode(user.getPassword()));
        userEntity.setRole(Role.USER);
        userRepo.save(userEntity);
    }

    @Override
    public void updateUser(User user) {
        userRepo.save(user);
    }

    @Override
    public void deleteUser(Long id) {
       userRepo.deleteById(id);
    }

    @Override
    public Optional<User> getUserByUsername(String username) {
        return userRepo.findByUsername(username);
    }

    @Override
    public Optional<User> getUserByEmail(String email) {
        return userRepo.findByEmail(email);
    }
}
