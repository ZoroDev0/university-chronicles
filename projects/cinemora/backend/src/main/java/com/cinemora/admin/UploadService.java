package com.cinemora.admin;

import com.cinemora.common.BadRequestException;
import com.cinemora.config.CinemoraProperties;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Stores admin-uploaded artwork. The declared content type is not trusted: the file's magic bytes must identify a
 * JPEG, PNG or WebP image, and the stored name is a random UUID so users cannot choose paths.
 */
@Service
public class UploadService {

    private static final Logger log = LoggerFactory.getLogger(UploadService.class);
    static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final Map<String, String> EXTENSIONS = Map.of(
            "image/jpeg", "jpg", "image/png", "png", "image/webp", "webp");

    private final Path root;
    private final String publicBase;

    public UploadService(CinemoraProperties props) {
        this.root = Path.of(props.uploads().dir()).toAbsolutePath().normalize();
        String base = props.uploads().publicBasePath();
        this.publicBase = base.endsWith("/") ? base.substring(0, base.length() - 1) : base;
    }

    public Path root() {
        return root;
    }

    public AdminDtos.UploadResponse storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("No file was uploaded");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BadRequestException("Images must be 5 MB or smaller");
        }
        String detected;
        try (InputStream in = file.getInputStream()) {
            detected = sniff(in.readNBytes(12));
        } catch (IOException e) {
            throw new BadRequestException("Could not read the uploaded file");
        }
        if (detected == null) {
            throw new BadRequestException("Only JPEG, PNG or WebP images are accepted");
        }
        String name = UUID.randomUUID() + "." + EXTENSIONS.get(detected);
        try {
            Files.createDirectories(root);
            Path target = root.resolve(name).normalize();
            if (!target.startsWith(root)) {
                throw new BadRequestException("Invalid file name");
            }
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            log.error("Failed to store upload", e);
            throw new IllegalStateException("Could not store the uploaded file", e);
        }
        log.info("Stored uploaded image {} ({} bytes)", name, file.getSize());
        return new AdminDtos.UploadResponse(publicBase + "/" + name, detected, file.getSize());
    }

    static String sniff(byte[] h) {
        if (h.length >= 3 && (h[0] & 0xff) == 0xFF && (h[1] & 0xff) == 0xD8 && (h[2] & 0xff) == 0xFF) {
            return "image/jpeg";
        }
        if (h.length >= 8 && (h[0] & 0xff) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G') {
            return "image/png";
        }
        if (h.length >= 12 && h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
                && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P') {
            return "image/webp";
        }
        return null;
    }
}
