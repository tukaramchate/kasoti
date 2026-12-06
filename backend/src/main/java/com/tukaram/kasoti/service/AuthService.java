package com.tukaram.kasoti.service;

import com.tukaram.kasoti.dto.AuthResponse;
import com.tukaram.kasoti.dto.LoginRequest;
import com.tukaram.kasoti.dto.RegisterRequest;
import com.tukaram.kasoti.dto.UserDTO;
import com.tukaram.kasoti.exception.AccountLockedException;
import com.tukaram.kasoti.exception.BadRequestException;
import com.tukaram.kasoti.exception.ResourceNotFoundException;
import com.tukaram.kasoti.exception.UnauthorizedException;
import com.tukaram.kasoti.model.Role;
import com.tukaram.kasoti.model.User;
import com.tukaram.kasoti.repository.UserRepository;
import com.tukaram.kasoti.security.JwtTokenProvider;
import com.tukaram.kasoti.security.LoginAttemptService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuthService {

    /** Same message for unknown user and wrong password, so usernames can't be probed. */
    static final String INVALID_CREDENTIALS = "Invalid username or password";
    private static final String DUPLICATE_ACCOUNT = "Username or email already exists";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final LoginAttemptService loginAttemptService;
    private final PasswordResetService passwordResetService;
    private final EmailService emailService;

    /** BCrypt hash checked against when the user doesn't exist, so both cases take as long. */
    private volatile String dummyPasswordHash;

    /**
     * Register a new student. Usernames and emails are unique ignoring case; emails are
     * stored lower-cased. Teacher and admin accounts are only created by an admin.
     */
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.getEmail());

        if (userRepository.existsByUsernameIgnoreCase(request.getUsername())) {
            throw new BadRequestException("Username already exists");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("Email already exists");
        }

        User savedUser;
        try {
            // Flush now so a concurrent duplicate fails here (400) instead of at commit (500)
            savedUser = userRepository.saveAndFlush(User.builder()
                    .name(request.getName())
                    .username(request.getUsername())
                    .email(email)
                    .password(passwordEncoder.encode(request.getPassword()))
                    .phone(request.getPhone())
                    .role(Role.STUDENT)
                    .build());
        } catch (DataIntegrityViolationException e) {
            throw new BadRequestException(DUPLICATE_ACCOUNT);
        }

        return new AuthResponse(issueToken(savedUser), convertToDTO(savedUser), "Registration successful");
    }

    /**
     * Authenticate and return a JWT. Failures are counted per (username, client IP);
     * unknown usernames are treated exactly like wrong passwords.
     */
    public AuthResponse login(LoginRequest request, String clientIp) {
        String username = request.getUsername();

        if (loginAttemptService.isLocked(username, clientIp)) {
            throw new AccountLockedException(loginAttemptService.getRemainingLockTimeMinutes(username, clientIp));
        }

        Optional<User> user = userRepository.findByUsername(username);
        // Always run one BCrypt check, so the response time doesn't reveal whether the user exists
        String hash = user.map(User::getPassword).orElseGet(this::dummyPasswordHash);
        boolean passwordMatches = passwordEncoder.matches(request.getPassword(), hash);

        if (user.isEmpty() || !passwordMatches) {
            loginAttemptService.loginFailed(username, clientIp);
            if (loginAttemptService.isLocked(username, clientIp)) {
                throw new AccountLockedException(
                        loginAttemptService.getRemainingLockTimeMinutes(username, clientIp));
            }
            throw new UnauthorizedException(INVALID_CREDENTIALS);
        }

        loginAttemptService.loginSucceeded(username, clientIp);
        return new AuthResponse(issueToken(user.get()), convertToDTO(user.get()));
    }

    /**
     * Change the password. Every token issued before is invalidated; the returned
     * token keeps the current session signed in.
     */
    @Transactional
    public String changePassword(String username, String currentPassword, String newPassword) {
        User user = findUserByUsername(username);

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new BadRequestException("Current password is incorrect");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.bumpTokenVersion();
        userRepository.save(user);
        passwordResetService.invalidateAllForUser(user.getId());
        return issueToken(user);
    }

    /**
     * Get user profile by username.
     */
    public UserDTO getProfile(String username) {
        return convertToDTO(findUserByUsername(username));
    }

    /**
     * Update user profile.
     */
    @Transactional
    public UserDTO updateProfile(String username, String name, String email, String phone) {
        User user = findUserByUsername(username);

        if (name != null) {
            user.setName(name);
        }

        if (email != null) {
            String normalized = normalizeEmail(email);
            if (!normalized.equalsIgnoreCase(user.getEmail())) {
                if (userRepository.existsByEmailIgnoreCase(normalized)) {
                    throw new BadRequestException("Email already exists");
                }
                user.setEmail(normalized);
            }
        }

        if (phone != null) {
            user.setPhone(phone);
        }

        try {
            return convertToDTO(userRepository.saveAndFlush(user));
        } catch (DataIntegrityViolationException e) {
            throw new BadRequestException("Email already exists");
        }
    }

    /**
     * Email a password reset token if the address belongs to an account.
     * Says nothing either way, so registered emails can't be discovered.
     */
    @Transactional
    public void forgotPassword(String email) {
        userRepository.findFirstByEmailIgnoreCaseOrderByIdAsc(normalizeEmail(email))
                .ifPresent(user -> {
                    String token = passwordResetService.generateResetToken(user.getId());
                    emailService.sendPasswordResetEmail(
                            user.getEmail(), token, PasswordResetService.TOKEN_EXPIRY_MINUTES);
                });
    }

    /**
     * Reset the password with a token from the email. Logs out every session and
     * clears any login lockout of the account.
     */
    @Transactional
    public void resetPassword(String token, String newPassword) {
        Long userId = passwordResetService.validateToken(token)
                .orElseThrow(() -> new BadRequestException("Invalid or expired reset token"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BadRequestException("Invalid or expired reset token"));
        user.setPassword(passwordEncoder.encode(newPassword));
        user.bumpTokenVersion();
        userRepository.save(user);

        passwordResetService.invalidateAllForUser(userId);
        loginAttemptService.clearForUsername(user.getUsername());
    }

    // ========== Helper Methods ==========

    private String issueToken(User user) {
        return jwtTokenProvider.generateToken(
                user.getUsername(), user.getId(), user.getRole(), user.currentTokenVersion());
    }

    private String dummyPasswordHash() {
        String hash = dummyPasswordHash;
        if (hash == null) {
            hash = passwordEncoder.encode("dummy-password-for-timing");
            dummyPasswordHash = hash;
        }
        return hash;
    }

    private static String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    private User findUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", username));
    }

    private UserDTO convertToDTO(User user) {
        return UserDTO.builder()
                .id(user.getId())
                .name(user.getName())
                .username(user.getUsername())
                .email(user.getEmail())
                .phone(user.getPhone())
                .role(user.getRole())
                .build();
    }
}
