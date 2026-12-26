package com.packages.backend.service;

import java.nio.file.Path;
import java.util.Collection;
import java.util.Optional;

/**
 * Keeps the pictures on the disk of the server, in two sizes: the one a screen displays and a
 * thumbnail for the lists. A picture is named at random, its name being what protects it.
 */
public interface PictureStorage {

  /**
   * Checks, resizes and re encodes an image, without writing anything.
   *
   * @param image bytes of the submitted file
   * @return the JPEG versions to store
   */
  EncodedPicture encode(byte[] image);

  /**
   * Writes both versions of a picture.
   *
   * @return the name the picture has been stored under
   */
  String store(EncodedPicture picture);

  /**
   * Writes both versions of a picture under a given name.
   */
  void store(String fileName, EncodedPicture picture);

  /**
   * Tells whether a stored picture is exactly that one.
   */
  boolean holds(String fileName, EncodedPicture picture);

  /**
   * Tells whether a picture has its files.
   */
  boolean exists(String fileName);

  /**
   * Finds a stored file from the last segment of its address.
   */
  Optional<Path> find(String file);

  /**
   * Removes pictures once the running transaction has been committed, so that a rolled back
   * deletion does not leave rows without their files.
   */
  void deleteAfterCommit(Collection<String> fileNames);

  record EncodedPicture(byte[] full, byte[] thumbnail) {
  }
}
