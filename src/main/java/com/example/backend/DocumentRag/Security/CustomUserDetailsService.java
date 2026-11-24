package com.example.backend.DocumentRag.Security;

import com.example.backend.DocumentRag.Entity.User;
import com.example.backend.DocumentRag.Repo.UserRepo;
import com.example.backend.DocumentRag.Service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserService userService;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
      return  userService.getUserByUsername(username).orElseThrow(()->new UsernameNotFoundException("Invalid username or password"));
    }
}
