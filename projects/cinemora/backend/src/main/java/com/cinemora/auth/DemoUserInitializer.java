package com.cinemora.auth;

import com.cinemora.config.CinemoraProperties;
import com.cinemora.profile.Profile;
import com.cinemora.profile.ProfileRepository;
import com.cinemora.user.Role;
import com.cinemora.user.User;
import com.cinemora.user.UserRepository;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the demo admin and viewer accounts when {@code cinemora.demo.seed-users=true}
 * (enabled by default only in the dev profile). Idempotent: existing accounts are never touched,
 * so restarting does not create duplicates or reset passwords.
 */
@Component
@Order(1)
public class DemoUserInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoUserInitializer.class);

    private final CinemoraProperties props;
    private final UserRepository users;
    private final ProfileRepository profiles;
    private final PasswordEncoder encoder;

    public DemoUserInitializer(CinemoraProperties props, UserRepository users, ProfileRepository profiles,
                               PasswordEncoder encoder) {
        this.props = props;
        this.users = users;
        this.profiles = profiles;
        this.encoder = encoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        CinemoraProperties.Demo demo = props.demo();
        if (demo == null || !demo.seedUsers()) {
            return;
        }
        ensure(demo.adminEmail(), demo.adminPassword(), Role.ADMIN, "Admin");
        ensure(demo.userEmail(), demo.userPassword(), Role.USER, "Demo Viewer");
    }

    private void ensure(String email, String password, Role role, String displayName) {
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            return;
        }
        String normalised = email.trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmailIgnoreCase(normalised)) {
            return;
        }
        User user = users.save(new User(normalised, encoder.encode(password), role));
        Profile profile = new Profile(user, displayName);
        profile.setAvatarColor(role == Role.ADMIN ? "#F5C518" : "#E50914");
        profiles.save(profile);
        log.warn("Created demo {} account {} (development use only)", role, normalised);
    }
}
