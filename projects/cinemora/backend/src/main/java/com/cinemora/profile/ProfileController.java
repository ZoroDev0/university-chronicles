package com.cinemora.profile;

import com.cinemora.security.UserPrincipal;
import com.cinemora.user.UserDto;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public UserDto get(@AuthenticationPrincipal UserPrincipal principal) {
        return profileService.current(principal.id());
    }

    @PutMapping
    public UserDto update(@AuthenticationPrincipal UserPrincipal principal,
                          @Valid @RequestBody ProfileUpdateRequest request) {
        return profileService.update(principal.id(), request);
    }
}
