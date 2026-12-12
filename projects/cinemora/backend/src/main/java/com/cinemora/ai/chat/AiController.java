package com.cinemora.ai.chat;

import com.cinemora.security.UserPrincipal;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final ChatService chatService;

    public AiController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping("/status")
    public ChatDtos.AiStatus status() {
        return chatService.status();
    }

    @PostMapping("/chat")
    public ChatDtos.ChatResponse chat(@AuthenticationPrincipal UserPrincipal principal,
                                      @Valid @RequestBody ChatDtos.ChatRequest request) {
        return chatService.chat(principal.id(), request);
    }

    @GetMapping("/sessions")
    public List<ChatDtos.SessionDto> sessions(@AuthenticationPrincipal UserPrincipal principal) {
        return chatService.sessions(principal.id());
    }

    @GetMapping("/sessions/{id}/messages")
    public List<ChatDtos.MessageDto> messages(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        return chatService.messages(principal.id(), id);
    }

    @DeleteMapping("/sessions/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        chatService.deleteSession(principal.id(), id);
        return ResponseEntity.noContent().build();
    }
}
