package com.securefilewiper.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank(message = "Username is required")
            @Size(min = 3, max = 40, message = "Username must be 3 to 40 characters")
            @Pattern(regexp = "^[a-zA-Z0-9._-]+$", message = "Username may contain only letters, numbers, dot, underscore, or hyphen")
            String username,

            @NotBlank(message = "Email is required")
            @Email(message = "Please provide a valid email address")
            @Size(max = 160)
            String email,

            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName,

            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 128, message = "Password must be at least 8 characters")
            @Pattern(
                    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$",
                    message = "Password must include at least one uppercase letter, one lowercase letter, and one digit"
            )
            String password
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email or username is required")
            String identifier,

            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required")
            String currentPassword,

            @NotBlank(message = "New password is required")
            @Size(min = 8, max = 128, message = "Password must be at least 8 characters")
            @Pattern(
                    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$",
                    message = "New password must include uppercase, lowercase, and a digit"
            )
            String newPassword
    ) {}

    public record UserProfileResponse(
            Long id,
            String username,
            String email,
            String fullName,
            List<String> roles,
            Instant createdAt
    ) {}

    public record AuthResponse(
            String token,
            String tokenType,
            long expiresInMs,
            UserProfileResponse user
    ) {}
}
