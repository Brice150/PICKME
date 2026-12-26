package com.packages.backend.service.impl;

import com.packages.backend.exception.InvalidPictureException;
import com.packages.backend.service.PictureStorage;
import com.packages.backend.service.PictureStorage.EncodedPicture;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("LegacyPictureMigration")
class LegacyPictureMigrationTest {

  private static final String SELECT = "SELECT content FROM pictures WHERE id = ?";
  private static final EncodedPicture ENCODED = new EncodedPicture(new byte[]{1}, new byte[]{2});
  private static final byte[] IMAGE = {1, 2, 3};

  @Mock
  private JdbcTemplate jdbcTemplate;
  @Mock
  private PictureStorage pictureStorage;

  @InjectMocks
  private LegacyPictureMigration migration;

  private void rows(Long id, String fileName) {
    Map<String, Object> row = new HashMap<>();
    row.put("id", id);
    row.put("file_name", fileName);
    when(jdbcTemplate.queryForList(anyString())).thenReturn(List.of(row));
  }

  @Test
  @DisplayName("moves a base64 picture to the disk and records its name")
  void movesALegacyPicture() {
    rows(1L, null);
    when(jdbcTemplate.queryForObject(SELECT, String.class, 1L)).thenReturn("\"data:image/jpeg;base64,AQID\"");
    when(pictureStorage.encode(IMAGE)).thenReturn(ENCODED);
    when(pictureStorage.store(ENCODED)).thenReturn("name");

    migration.run(null);

    verify(jdbcTemplate).update("UPDATE pictures SET file_name = ? WHERE id = ?", "name", 1L);
  }

  @Test
  @DisplayName("rebuilds a lost file under the same name")
  void rebuildsALostFile() {
    rows(1L, "name");
    when(jdbcTemplate.queryForObject(SELECT, String.class, 1L)).thenReturn("AQID");
    when(pictureStorage.encode(IMAGE)).thenReturn(ENCODED);

    migration.run(null);

    verify(pictureStorage).store("name", ENCODED);
  }

  @Test
  @DisplayName("leaves a picture that has its files")
  void leavesAStoredPicture() {
    rows(1L, "name");
    when(pictureStorage.exists("name")).thenReturn(true);

    migration.run(null);

    verify(pictureStorage, never()).encode(any());
  }

  @Test
  @DisplayName("carries on when a content is not a picture")
  void skipsAnUnreadableContent() {
    rows(1L, null);
    when(jdbcTemplate.queryForObject(SELECT, String.class, 1L)).thenReturn("AQID");
    when(pictureStorage.encode(IMAGE)).thenThrow(new InvalidPictureException("Not a picture"));

    migration.run(null);

    verify(pictureStorage, never()).store(any(EncodedPicture.class));
  }
}
