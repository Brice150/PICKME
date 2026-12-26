package com.packages.backend.controller;

import com.packages.backend.model.entity.Picture;
import com.packages.backend.service.PictureService;
import com.packages.backend.service.ServiceStatus;
import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/picture")
@PreAuthorize("hasAnyRole('ROLE_ADMIN', 'ROLE_USER')")
public class PictureController {

  private final PictureService pictureService;

  public PictureController(PictureService pictureService) {
    this.pictureService = pictureService;
  }

  @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  public ResponseEntity<Picture> addPicture(@RequestParam("file") MultipartFile file) throws IOException {
    Optional<Picture> addedPicture = pictureService.addPicture(file.getBytes());
    return addedPicture.map(newPicture -> new ResponseEntity<>(newPicture, HttpStatus.CREATED)).orElseGet(() -> new ResponseEntity<>(HttpStatus.FORBIDDEN));
  }

  @GetMapping("/user/{userId}")
  public ResponseEntity<List<Picture>> getUserPictures(@PathVariable("userId") Long userId) {
    return new ResponseEntity<>(pictureService.getUserPictures(userId), HttpStatus.OK);
  }

  @PutMapping("/{pictureId}")
  public ResponseEntity<Void> selectMainPicture(@PathVariable("pictureId") Long pictureId) {
    return pictureService.selectMainPictureById(pictureId) == ServiceStatus.OK ?
      new ResponseEntity<>(HttpStatus.OK) :
      new ResponseEntity<>(HttpStatus.FORBIDDEN);
  }

  @DeleteMapping("/{pictureId}")
  public ResponseEntity<Void> deletePicture(@PathVariable("pictureId") Long pictureId) {
    return pictureService.deletePictureById(pictureId) == ServiceStatus.OK ?
      new ResponseEntity<>(HttpStatus.OK) :
      new ResponseEntity<>(HttpStatus.FORBIDDEN);
  }
}
