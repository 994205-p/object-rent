package com.objectrent.backend.user;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.SecureRandom;
import java.util.Base64;

@Service
public class UserService {

    private final UserRepository repository;

    public UserService(UserRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public User register(User user) {

        if (repository.existsByEmail(user.getEmail().toLowerCase())) {
            throw new IllegalArgumentException("Email already registered");
        }

        user.setPassword(hashPassword(user.getPassword()));

        return repository.save(user);
    }

    public User login(String email, String password) {

        User user = repository.findByEmail(email.toLowerCase())
                .orElseThrow(() ->
                        new IllegalArgumentException("Invalid email or password"));

        if (!verifyPassword(password, user.getPassword())) {
            throw new IllegalArgumentException("Invalid email or password");
        }

        return user;
    }

    public User getProfile(Long id) {
        return repository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));
    }

    @Transactional
    public User updateProfile(Long id, String name,
                              String phoneNumber, String address) {

        User user = getProfile(id);

        user.setName(name);
        user.setPhoneNumber(phoneNumber);
        user.setAddress(address);

        return repository.save(user);
    }

    private String hashPassword(String password) {
        try {
            byte[] salt = new byte[16];
            new SecureRandom().nextBytes(salt);

            PBEKeySpec spec = new PBEKeySpec(
                    password.toCharArray(), salt, 210000, 256);

            byte[] hash = SecretKeyFactory
                    .getInstance("PBKDF2WithHmacSHA256")
                    .generateSecret(spec).getEncoded();

            spec.clearPassword();

            return Base64.getEncoder().encodeToString(salt)
                    + ":" + Base64.getEncoder().encodeToString(hash);

        } catch (Exception e) {
            throw new IllegalStateException("Password hashing failed");
        }
    }

    private boolean verifyPassword(String password, String storedPassword) {
        try {
            String[] parts = storedPassword.split(":");

            byte[] salt = Base64.getDecoder().decode(parts[0]);
            byte[] originalHash = Base64.getDecoder().decode(parts[1]);

            PBEKeySpec spec = new PBEKeySpec(
                    password.toCharArray(), salt, 210000, 256);

            byte[] newHash = SecretKeyFactory
                    .getInstance("PBKDF2WithHmacSHA256")
                    .generateSecret(spec).getEncoded();

            spec.clearPassword();

            return java.security.MessageDigest.isEqual(
                    originalHash, newHash);

        } catch (Exception e) {
            return false;
        }
    }
}