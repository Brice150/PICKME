package com.packages.backend.service.impl;

import com.packages.backend.exception.InvalidPictureException;
import com.packages.backend.service.PictureStorage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.Base64;
import java.util.Map;

/**
 * Writes the files of the pictures still held as base64 in the database: the ones saved before the
 * pictures moved to the disk, and the ones whose file has been lost. The database column is left
 * untouched, so that nothing is lost when the directory turns out not to be persistent.
 */
@Component
public class LegacyPictureMigration implements ApplicationRunner {

  private static final Logger LOGGER = LoggerFactory.getLogger(LegacyPictureMigration.class);

  private final JdbcTemplate jdbcTemplate;
  private final PictureStorage pictureStorage;

  public LegacyPictureMigration(JdbcTemplate jdbcTemplate, PictureStorage pictureStorage) {
    this.jdbcTemplate = jdbcTemplate;
    this.pictureStorage = pictureStorage;
  }

  @Override
  public void run(ApplicationArguments arguments) {
    // The identifiers first, then one content at a time: all of them would not fit in memory.
    jdbcTemplate.queryForList("SELECT id, file_name FROM pictures WHERE content IS NOT NULL")
      .forEach(this::restore);
  }

  private void restore(Map<String, Object> row) {
    Object id = row.get("id");
    String fileName = (String) row.get("file_name");
    if (fileName != null && pictureStorage.exists(fileName)) {
      return;
    }
    String content = jdbcTemplate.queryForObject("SELECT content FROM pictures WHERE id = ?", String.class, id);
    try {
      PictureStorage.EncodedPicture picture = pictureStorage.encode(decode(content));
      if (fileName == null) {
        jdbcTemplate.update("UPDATE pictures SET file_name = ? WHERE id = ?", pictureStorage.store(picture), id);
      } else {
        pictureStorage.store(fileName, picture);
      }
    } catch (InvalidPictureException | IllegalArgumentException exception) {
      LOGGER.warn("Picture {} could not be moved to the disk: {}", id, exception.getMessage());
    }
  }

  private byte[] decode(String content) {
    // The content is a data URL, sometimes wrapped in the quotes of a JSON string.
    String base64 = content.substring(content.indexOf(',') + 1).replace("\"", "").trim();
    return Base64.getDecoder().decode(base64);
  }
}
