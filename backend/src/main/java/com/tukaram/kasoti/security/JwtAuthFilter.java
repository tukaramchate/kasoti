package com.tukaram.kasoti.security;

import com.tukaram.kasoti.model.Role;
import com.tukaram.kasoti.repository.UserRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String token = getTokenFromRequest(request);

        if (StringUtils.hasText(token)) {
            try {
                // Parse token ONCE — validates signature and expiry; extracts all claims in one pass
                Claims claims = jwtTokenProvider.parseClaims(token);
                String username = jwtTokenProvider.getUsernameFromClaims(claims);
                Long userId = jwtTokenProvider.getUserIdFromClaims(claims);
                Role role = jwtTokenProvider.getRoleFromClaims(claims);

                // Reject tokens of deleted users and tokens issued before the last password change
                int tokenVersion = jwtTokenProvider.getTokenVersionFromClaims(claims);
                Integer currentVersion = userRepository.findTokenVersionById(userId).orElse(null);
                if (currentVersion == null || currentVersion != tokenVersion) {
                    log.debug("Rejected outdated or orphaned JWT for user id {}", userId);
                    filterChain.doFilter(request, response);
                    return;
                }

                UserPrincipal principal = new UserPrincipal(userId, username, role);

                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + role.name())));

                SecurityContextHolder.getContext().setAuthentication(authentication);
            } catch (JwtException | IllegalArgumentException e) {
                log.warn("Invalid JWT token for request [{}]: {}", request.getRequestURI(), e.getMessage());
            }
        }

        filterChain.doFilter(request, response);
    }

    private String getTokenFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}
