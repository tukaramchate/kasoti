package com.tukaram.kasoti.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.UUID;

@Slf4j
@Service
public class FileStorageService {

    @Value("${file.upload-dir:uploads/proctoring}")
    private String uploadDir;

    private Path rootLocation;

    @PostConstruct
    public void init() {
        this.rootLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootLocation);
            log.info("File storage directory initialized at {}", this.rootLocation);
        } catch (IOException e) {
            log.error("Could not create upload directory", e);
            throw new RuntimeException("Could not initialize storage directory", e);
        }
    }

    /**
     * Decode a base64 image and save it to the file system.
     * @param base64 The base64 string (optionally with data URI prefix).
     * @return The relative filename/path stored on disk, or null if failed.
     */
    public String saveBase64Image(String base64) {
        if (base64 == null || base64.isBlank()) {
            return null;
        }

        try {
            String data = base64.contains(",") ? base64.split(",", 2)[1] : base64;
            byte[] imageBytes = Base64.getDecoder().decode(data);
            
            String filename = UUID.randomUUID().toString() + ".jpg"; // Storing as generic .jpg
            Path destinationFile = this.rootLocation.resolve(Paths.get(filename)).normalize().toAbsolutePath();
            
            if (!destinationFile.getParent().equals(this.rootLocation.toAbsolutePath())) {
                throw new SecurityException("Cannot store file outside current directory.");
            }
            
            Files.write(destinationFile, imageBytes);
            return filename;
        } catch (Exception e) {
            log.error("Failed to store image: {}", e.getMessage());
            return null;
        }
    }

    /**
     * Read an image from disk and return as byte array.
     */
    public byte[] readImage(String filename) {
        if (filename == null || filename.isBlank()) {
            return null;
        }
        try {
            Path file = this.rootLocation.resolve(filename).normalize().toAbsolutePath();
            if (!file.getParent().equals(this.rootLocation.toAbsolutePath())) {
                throw new SecurityException("Cannot read file outside current directory.");
            }
            if (Files.exists(file) && Files.isReadable(file)) {
                return Files.readAllBytes(file);
            }
            return null;
        } catch (IOException e) {
            log.error("Failed to read image {}: {}", filename, e.getMessage());
            return null;
        }
    }
}
