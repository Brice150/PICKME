package com.packages.backend.service.impl;

import com.packages.backend.exception.InvalidPictureException;
import com.packages.backend.service.PictureStorage.EncodedPicture;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DisplayName("PictureStorageImpl")
class PictureStorageImplTest {

  @TempDir
  private Path directory;

  private PictureStorageImpl storage;

  @BeforeEach
  void setUp() {
    storage = new PictureStorageImpl(directory);
  }

  private static byte[] image(String format, int width, int height) throws IOException {
    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
    ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), format, bytes);
    return bytes.toByteArray();
  }

  private static BufferedImage decode(byte[] bytes) throws IOException {
    return ImageIO.read(new ByteArrayInputStream(bytes));
  }

  @Test
  @DisplayName("shrinks a large picture and makes its thumbnail")
  void encodeShrinksALargePicture() throws IOException {
    EncodedPicture encoded = storage.encode(image("png", 2400, 1200));

    assertThat(decode(encoded.full()).getWidth()).isEqualTo(1200);
    assertThat(decode(encoded.full()).getHeight()).isEqualTo(600);
    assertThat(decode(encoded.thumbnail()).getWidth()).isEqualTo(240);
  }

  @Test
  @DisplayName("never enlarges a small picture")
  void encodeKeepsASmallPictureAsIs() throws IOException {
    EncodedPicture encoded = storage.encode(image("jpg", 100, 50));

    assertThat(decode(encoded.full()).getWidth()).isEqualTo(100);
    assertThat(decode(encoded.thumbnail()).getHeight()).isEqualTo(50);
  }

  @Test
  @DisplayName("refuses what is not a JPEG or a PNG")
  void encodeRefusesOtherFiles() throws IOException {
    assertThatThrownBy(() -> storage.encode("text".getBytes()))
      .isInstanceOf(InvalidPictureException.class);
    byte[] gif = image("gif", 10, 10);
    assertThatThrownBy(() -> storage.encode(gif))
      .isInstanceOf(InvalidPictureException.class)
      .hasMessage("Only JPEG and PNG pictures are accepted");
  }

  @Test
  @DisplayName("refuses a picture too large to be decoded safely")
  void encodeRefusesAHugePicture() throws IOException {
    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
    ImageIO.write(new BufferedImage(8000, 6000, BufferedImage.TYPE_BYTE_BINARY), "png", bytes);

    assertThatThrownBy(() -> storage.encode(bytes.toByteArray()))
      .isInstanceOf(InvalidPictureException.class)
      .hasMessage("The picture is too large");
  }

  @Test
  @DisplayName("refuses a truncated picture")
  void encodeRefusesATruncatedPicture() throws IOException {
    byte[] truncated = Arrays.copyOf(image("png", 100, 100), 40);

    assertThatThrownBy(() -> storage.encode(truncated))
      .isInstanceOf(InvalidPictureException.class)
      .hasMessage("The picture cannot be read");
  }

  @Test
  @DisplayName("writes, recognises and finds a picture")
  void storeWritesBothVersions() throws IOException {
    EncodedPicture encoded = storage.encode(image("jpg", 300, 300));

    String name = storage.store(encoded);

    assertThat(storage.exists(name)).isTrue();
    assertThat(storage.holds(name, encoded)).isTrue();
    assertThat(storage.holds(name, new EncodedPicture(new byte[]{1}, new byte[]{2}))).isFalse();
    assertThat(storage.holds(null, encoded)).isFalse();
    assertThat(storage.holds("missing", encoded)).isFalse();
    assertThat(storage.find(name + ".jpg")).isPresent();
    assertThat(storage.find(name + "_thumb.jpg")).isPresent();
  }

  @Test
  @DisplayName("tells a picture that lost one of its files")
  void existsNeedsBothFiles() throws IOException {
    Files.write(directory.resolve("half.jpg"), new byte[]{1});

    assertThat(storage.exists("half")).isFalse();
    assertThat(storage.exists("none")).isFalse();
  }

  @Test
  @DisplayName("serves nothing but the files it names")
  void findRefusesAnyOtherName() {
    assertThat(storage.find("../application.yml")).isEmpty();
    assertThat(storage.find("00000000-0000-0000-0000-000000000000.jpg")).isEmpty();
  }

  @Test
  @DisplayName("deletes right away outside of a transaction")
  void deleteOutsideOfATransaction() throws IOException {
    String name = storage.store(storage.encode(image("jpg", 10, 10)));

    storage.deleteAfterCommit(Arrays.asList(name, null));

    assertThat(storage.exists(name)).isFalse();
  }

  @Test
  @DisplayName("waits for the commit before deleting")
  void deleteWaitsForTheCommit() throws IOException {
    String name = storage.store(storage.encode(image("jpg", 10, 10)));
    TransactionSynchronizationManager.initSynchronization();
    try {
      storage.deleteAfterCommit(List.of(name));
      assertThat(storage.exists(name)).isTrue();

      TransactionSynchronizationManager.getSynchronizations().forEach(TransactionSynchronization::afterCommit);

      assertThat(storage.exists(name)).isFalse();
    } finally {
      TransactionSynchronizationManager.clearSynchronization();
    }
  }

  @Test
  @DisplayName("reports a disk that refuses the operation")
  void reportsDiskErrors() throws IOException {
    Path file = Files.write(directory.resolve("file"), new byte[]{1});
    assertThatThrownBy(() -> new PictureStorageImpl(file)).isInstanceOf(UncheckedIOException.class);

    EncodedPicture encoded = storage.encode(image("jpg", 10, 10));
    assertThatThrownBy(() -> storage.store("missing/name", encoded)).isInstanceOf(UncheckedIOException.class);

    Files.createDirectory(directory.resolve("folder.jpg"));
    assertThatThrownBy(() -> storage.holds("folder", encoded)).isInstanceOf(UncheckedIOException.class);

    Files.write(directory.resolve("folder.jpg").resolve("child"), new byte[]{1});
    assertThatThrownBy(() -> storage.deleteAfterCommit(List.of("folder"))).isInstanceOf(UncheckedIOException.class);
  }
}
