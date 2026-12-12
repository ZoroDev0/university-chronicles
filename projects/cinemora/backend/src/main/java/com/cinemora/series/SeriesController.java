package com.cinemora.series;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/series")
public class SeriesController {

    private final SeriesService seriesService;

    public SeriesController(SeriesService seriesService) {
        this.seriesService = seriesService;
    }

    @GetMapping
    public List<SeriesDtos.SeriesSummary> list() {
        return seriesService.list();
    }

    @GetMapping("/{id}")
    public SeriesDtos.SeriesDetail get(@PathVariable Long id) {
        return seriesService.get(id);
    }
}
