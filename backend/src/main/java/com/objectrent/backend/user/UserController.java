package com.objectrent.backend.user;

import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    public record RegisterRequest(
            String name,
            String email,
            String password,
            String phoneNumber,
            String address
    ) {}

    public record LoginRequest(
            String email,
            String password
    ) {}

    public record ProfileRequest(
            String name,
            String phoneNumber,
            String address
    ) {}

    public record ProfileResponse(
            Long id,
            String name,
            String email,
            String phoneNumber,
            String address
    ) {}

    @PostMapping("/register")
    public ResponseEntity<?> register(
            @RequestBody RegisterRequest request) {

        try {
            if (request.name() == null || request.name().isBlank()
                    || request.email() == null || request.email().isBlank()
                    || request.password() == null || request.password().length() < 8
                    || request.phoneNumber() == null || request.phoneNumber().isBlank()
                    || request.address() == null || request.address().isBlank()) {
                return ResponseEntity.badRequest().body("Invalid registration details");
            }

            User user = new User(
                    request.name().trim(),
                    request.email().trim().toLowerCase(),
                    request.password(),
                    request.phoneNumber().trim(),
                    request.address().trim()
            );

            User saved = service.register(user);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(toResponse(saved));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody LoginRequest request,
            HttpSession session) {

        try {
            User user = service.login(
                    request.email().trim(),
                    request.password()
            );

            session.setAttribute("userId", user.getId());

            return ResponseEntity.ok(toResponse(user));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(e.getMessage());
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> getProfile(HttpSession session) {

        Long userId = (Long) session.getAttribute("userId");

        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please login first");
        }

        return ResponseEntity.ok(toResponse(service.getProfile(userId)));
    }

    @PutMapping("/me")
    public ResponseEntity<?> updateProfile(
            @RequestBody ProfileRequest request,
            HttpSession session) {

        Long userId = (Long) session.getAttribute("userId");

        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please login first");
        }

        if (request.name() == null || request.name().isBlank()
                || request.phoneNumber() == null || request.phoneNumber().isBlank()
                || request.address() == null || request.address().isBlank()) {
            return ResponseEntity.badRequest().body("Invalid profile details");
        }

        User user = service.updateProfile(
                userId,
                request.name().trim(),
                request.phoneNumber().trim(),
                request.address().trim()
        );

        return ResponseEntity.ok(toResponse(user));
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpSession session) {

        session.invalidate();

        return ResponseEntity.ok("Logged out successfully");
    }

    private ProfileResponse toResponse(User user) {
        return new ProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhoneNumber(),
                user.getAddress()
        );
    }
}