package com.cinemora.streaming;

import com.cinemora.common.Auditable;
import com.cinemora.movie.Movie;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** Additional rendition of a movie (e.g. MP4 fallback for the primary HLS manifest, or extra trailers). */
@Entity
@Table(name = "video_assets")
public class VideoAsset extends Auditable {

    public enum AssetType { FEATURE, TRAILER }

    public enum Format { HLS, MP4 }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "movie_id", nullable = false)
    private Movie movie;

    @Enumerated(EnumType.STRING)
    @Column(name = "asset_type", nullable = false, length = 20)
    private AssetType assetType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Format format;

    @Column(nullable = false, length = 500)
    private String url;

    @Column(length = 20)
    private String quality;

    @Column(length = 120)
    private String label;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected VideoAsset() {}

    public VideoAsset(Movie movie, AssetType assetType, Format format, String url, String quality, String label, int sortOrder) {
        this.movie = movie;
        this.assetType = assetType;
        this.format = format;
        this.url = url;
        this.quality = quality;
        this.label = label;
        this.sortOrder = sortOrder;
    }

    public Long getId() { return id; }
    public Movie getMovie() { return movie; }
    public AssetType getAssetType() { return assetType; }
    public Format getFormat() { return format; }
    public String getUrl() { return url; }
    public String getQuality() { return quality; }
    public String getLabel() { return label; }
    public int getSortOrder() { return sortOrder; }

    public static Format detectFormat(String url) {
        String path = url.toLowerCase();
        int q = path.indexOf('?');
        if (q >= 0) path = path.substring(0, q);
        return path.endsWith(".m3u8") ? Format.HLS : Format.MP4;
    }
}
