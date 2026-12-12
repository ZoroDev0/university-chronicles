package com.cinemora.profile;

import com.cinemora.common.NotFoundException;
import com.cinemora.user.User;
import com.cinemora.user.UserDto;
import com.cinemora.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProfileService {

    private final ProfileRepository profiles;
    private final UserRepository users;

    public ProfileService(ProfileRepository profiles, UserRepository users) {
        this.profiles = profiles;
        this.users = users;
    }

    @Transactional
    public Profile getOrCreate(User user) {
        return profiles.findByUserId(user.getId())
                .orElseGet(() -> profiles.save(new Profile(user, defaultName(user.getEmail()))));
    }

    @Transactional
    public MaturityLevel maturityOf(Long userId) {
        return profiles.findByUserId(userId).map(Profile::getMaturityLevel).orElse(MaturityLevel.ADULT);
    }

    @Transactional
    public UserDto current(Long userId) {
        User user = users.findById(userId).orElseThrow(() -> NotFoundException.of("User", userId));
        return UserDto.from(user, getOrCreate(user));
    }

    @Transactional
    public UserDto update(Long userId, ProfileUpdateRequest request) {
        User user = users.findById(userId).orElseThrow(() -> NotFoundException.of("User", userId));
        Profile profile = getOrCreate(user);
        profile.setDisplayName(request.displayName().trim());
        if (request.avatarColor() != null) {
            profile.setAvatarColor(request.avatarColor());
        }
        if (request.maturityLevel() != null) {
            profile.setMaturityLevel(request.maturityLevel());
        }
        profile.setPreferredLanguage(request.preferredLanguage());
        return UserDto.from(user, profile);
    }

    static String defaultName(String email) {
        String local = email.contains("@") ? email.substring(0, email.indexOf('@')) : email;
        String cleaned = local.replaceAll("[^A-Za-z0-9 ]", " ").trim();
        if (cleaned.isEmpty()) {
            return "Viewer";
        }
        String name = Character.toUpperCase(cleaned.charAt(0)) + cleaned.substring(1);
        return name.length() > 60 ? name.substring(0, 60) : name;
    }
}
