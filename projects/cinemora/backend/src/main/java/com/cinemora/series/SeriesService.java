package com.cinemora.series;

import com.cinemora.common.NotFoundException;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class SeriesService {

    private final SeriesRepository series;
    private final EpisodeRepository episodes;

    public SeriesService(SeriesRepository series, EpisodeRepository episodes) {
        this.series = series;
        this.episodes = episodes;
    }

    public List<SeriesDtos.SeriesSummary> list() {
        return series.findAll(Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("rating")))
                .stream().map(SeriesDtos.SeriesSummary::from).toList();
    }

    public SeriesDtos.SeriesDetail get(Long id) {
        return SeriesDtos.SeriesDetail.from(
                series.findById(id).orElseThrow(() -> NotFoundException.of("Series", id)));
    }

    public Episode requireEpisode(Long id) {
        return episodes.findById(id).orElseThrow(() -> NotFoundException.of("Episode", id));
    }
}
