package com.cinemora.auth;

import com.cinemora.common.ConflictException;
import com.cinemora.profile.Profile;
import com.cinemora.profile.ProfileRepository;
import com.cinemora.profile.ProfileService;
import com.cinemora.security.JwtService;
import com.cinemora.security.TokenRevocationService;
import com.cinemora.security.UserPrincipal;
import com.cinemora.user.Role;
import com.cinemora.user.User;
import com.cinemora.user.UserDto;
import com.cinemora.user.UserRepository;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository users;
    private final ProfileRepository profiles;
    private final ProfileService profileService;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final TokenRevocationService revocation;

    public AuthService(UserRepository users, ProfileRepository profiles, ProfileService profileService,
                       PasswordEncoder passwordEncoder, AuthenticationManager authenticationManager,
                       JwtService jwtService, TokenRevocationService revocation) {
        this.users = users;
        this.profiles = profiles;
        this.profileService = profileService;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.revocation = revocation;
    }

    /** Public self-registration always creates a USER; admins are provisioned separately. */
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalise(request.email());
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with this email already exists");
        }
        User user = users.save(new User(email, passwordEncoder.encode(request.password()), Role.USER));
        Profile profile = profiles.save(new Profile(user, request.displayName().trim()));
        log.info("Registered new user id={}", user.getId());
        return tokenFor(user, profile);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalise(request.email()), request.password()));
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        User user = users.findById(principal.id()).orElseThrow();
        return tokenFor(user, profileService.getOrCreate(user));
    }

    public void logout(JwtService.ParsedToken token) {
        if (token != null) {
            revocation.revoke(token.jti(), token.expiresAt());
        }
    }

    private AuthResponse tokenFor(User user, Profile profile) {
        JwtService.IssuedToken issued = jwtService.issue(UserPrincipal.from(user));
        return AuthResponse.bearer(issued.token(), issued.expiresAt(), UserDto.from(user, profile));
    }

    static String normalise(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
