package com.cinemora.admin;

import com.cinemora.ai.chat.ChatService;
import com.cinemora.common.BadRequestException;
import com.cinemora.common.NotFoundException;
import com.cinemora.common.PageResponse;
import com.cinemora.genre.GenreRepository;
import com.cinemora.history.WatchHistoryRepository;
import com.cinemora.movie.Movie;
import com.cinemora.movie.MovieRepository;
import com.cinemora.movie.MovieSummaryDto;
import com.cinemora.profile.Profile;
import com.cinemora.profile.ProfileRepository;
import com.cinemora.series.SeriesRepository;
import com.cinemora.user.Role;
import com.cinemora.user.User;
import com.cinemora.user.UserRepository;
import com.cinemora.watchlist.WatchlistRepository;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {

    private final UserRepository users;
    private final ProfileRepository profiles;
    private final MovieRepository movies;
    private final SeriesRepository series;
    private final GenreRepository genres;
    private final WatchlistRepository watchlist;
    private final WatchHistoryRepository history;
    private final ChatService chat;

    public AdminService(UserRepository users, ProfileRepository profiles, MovieRepository movies,
                        SeriesRepository series, GenreRepository genres, WatchlistRepository watchlist,
                        WatchHistoryRepository history, ChatService chat) {
        this.users = users;
        this.profiles = profiles;
        this.movies = movies;
        this.series = series;
        this.genres = genres;
        this.watchlist = watchlist;
        this.history = history;
        this.chat = chat;
    }

    @Transactional(readOnly = true)
    public AdminDtos.Dashboard dashboard() {
        List<User> allUsers = users.findAll();
        long admins = allUsers.stream().filter(u -> u.getRole() == Role.ADMIN).count();
        List<Movie> allMovies = movies.findAll();

        // Popularity = real playback sessions recorded in watch_history, then catalogue popularity as tie-breaker.
        Map<Long, Long> views = new LinkedHashMap<>();
        for (Object[] row : history.countViewsPerMovie(PageRequest.of(0, 10))) {
            views.put((Long) row[0], ((Number) row[1]).longValue());
        }
        Map<Long, Movie> byId = allMovies.stream().collect(Collectors.toMap(Movie::getId, Function.identity()));
        List<Movie> ranked = new ArrayList<>(allMovies);
        ranked.sort(Comparator.<Movie>comparingLong(m -> views.getOrDefault(m.getId(), 0L)).reversed()
                .thenComparing(Comparator.comparingInt(Movie::getPopularity).reversed()));
        List<AdminDtos.PopularMovie> popular = ranked.stream().limit(8)
                .map(m -> new AdminDtos.PopularMovie(MovieSummaryDto.from(byId.get(m.getId())),
                        views.getOrDefault(m.getId(), 0L), watchlist.countByMovieId(m.getId())))
                .toList();

        List<AdminDtos.AdminUserDto> recentUsers = users.findAll(PageRequest.of(0, 6, Sort.by(Sort.Direction.DESC, "createdAt")))
                .map(u -> AdminDtos.AdminUserDto.from(u, displayName(u))).toList();

        List<AdminDtos.GenreStat> genreStats = genres.findAll(Sort.by("name")).stream()
                .map(g -> new AdminDtos.GenreStat(g.getName(), genres.countMovies(g.getId())))
                .sorted(Comparator.comparingLong(AdminDtos.GenreStat::movieCount).reversed())
                .toList();

        var status = chat.status();
        return new AdminDtos.Dashboard(allUsers.size(), admins, allMovies.size(), series.count(), genres.count(),
                watchlist.count(), history.count(), allMovies.stream().filter(Movie::isFeatured).count(),
                popular, recentUsers, genreStats, status.mode(), status.indexedChunks());
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminDtos.AdminUserDto> users(int page, int size) {
        var result = users.findAll(PageRequest.of(Math.max(page, 0), Math.max(1, Math.min(size, 100)),
                Sort.by(Sort.Direction.DESC, "createdAt")));
        return PageResponse.from(result, u -> AdminDtos.AdminUserDto.from(u, displayName(u)));
    }

    @Transactional
    public AdminDtos.AdminUserDto changeRole(Long actingAdminId, Long userId, Role role) {
        if (actingAdminId.equals(userId) && role != Role.ADMIN) {
            throw new BadRequestException("You cannot remove your own administrator role");
        }
        User user = users.findById(userId).orElseThrow(() -> NotFoundException.of("User", userId));
        user.setRole(role);
        return AdminDtos.AdminUserDto.from(user, displayName(user));
    }

    private String displayName(User u) {
        return profiles.findByUserId(u.getId()).map(Profile::getDisplayName).orElse(u.getEmail());
    }
}
