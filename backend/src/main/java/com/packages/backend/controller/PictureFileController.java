package com.packages.backend.controller;

import com.packages.backend.service.PictureStorage;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

/**
 * Serves the pictures. Public on purpose: an image tag sends no credentials to another origin, so
 * what protects a picture is its random name, only given to those allowed to see the profile.
 */
@RestController
@RequestMapping("/picture/file")
public class PictureFileController {

  private final PictureStorage pictureStorage;

  public PictureFileController(PictureStorage pictureStorage) {
    this.pictureStorage = pictureStorage;
  }

  @GetMapping("/{file}")
  public ResponseEntity<Resource> getPictureFile(@PathVariable("file") String file) {
    return pictureStorage.find(file)
      .<ResponseEntity<Resource>>map(path -> ResponseEntity.ok()
        .contentType(MediaType.IMAGE_JPEG)
        // A name never changes of content: the browser does not have to ask again.
        .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
        .body(new FileSystemResource(path)))
      .orElseGet(() -> ResponseEntity.notFound().build());
  }
}
