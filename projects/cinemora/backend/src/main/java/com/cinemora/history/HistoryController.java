package com.cinemora.history;

import com.cinemora.common.PageResponse;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/history")
public class HistoryController {

    private final HistoryService historyService;

    public HistoryController(HistoryService historyService) {
        this.historyService = historyService;
    }

    @GetMapping
    public PageResponse<HistoryDtos.HistoryEntryDto> history(@AuthenticationPrincipal UserPrincipal principal,
                                                             @RequestParam(defaultValue = "0") int page,
                                                             @RequestParam(defaultValue = "30") int size) {
        return historyService.history(principal.id(), page, size);
    }

    @PostMapping("/progress")
    public HistoryDtos.ProgressDto progress(@AuthenticationPrincipal UserPrincipal principal,
                                            @Valid @RequestBody HistoryDtos.ProgressRequest request) {
        return historyService.record(principal.id(), request);
    }

    @GetMapping("/continue-watching")
    public List<HistoryDtos.ContinueWatchingDto> continueWatching(@AuthenticationPrincipal UserPrincipal principal) {
        return historyService.continueWatching(principal.id());
    }

    @DeleteMapping("/continue-watching/{movieId}")
    public ResponseEntity<Void> removeContinue(@AuthenticationPrincipal UserPrincipal principal,
                                               @PathVariable Long movieId) {
        historyService.removeFromContinueWatching(principal.id(), movieId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> clear(@AuthenticationPrincipal UserPrincipal principal) {
        historyService.clearHistory(principal.id());
        return ResponseEntity.noContent().build();
    }
}
