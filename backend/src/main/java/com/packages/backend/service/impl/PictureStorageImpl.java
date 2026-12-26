package com.packages.backend.service.impl;

import com.packages.backend.exception.InvalidPictureException;
import com.packages.backend.service.PictureStorage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Collection;
import java.util.Iterator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class PictureStorageImpl implements PictureStorage {

  private static final int FULL_SIZE = 1200;
  private static final int THUMBNAIL_SIZE = 240;
  private static final float QUALITY = 0.8f;
  // Above this an image is refused before being decoded: a few kilobytes can describe an image
  // that takes gigabytes once in memory.
  private static final long MAX_PIXELS = 40_000_000L;
  private static final Set<String> ACCEPTED_FORMATS = Set.of("jpeg", "png");
  private static final Pattern SERVED_FILE =
    Pattern.compile("[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}(_thumb)?\\.jpg");

  private final Path directory;

  public PictureStorageImpl(@Value("${app.pictures.directory}") Path directory) {
    this.directory = directory;
    try {
      Files.createDirectories(directory);
    } catch (IOException exception) {
      throw new UncheckedIOException("The pictures directory cannot be created", exception);
    }
  }

  @Override
  public EncodedPicture encode(byte[] image) {
    try {
      BufferedImage source = read(image);
      return new EncodedPicture(toJpeg(source, FULL_SIZE), toJpeg(source, THUMBNAIL_SIZE));
    } catch (IOException exception) {
      throw new InvalidPictureException("The picture cannot be read");
    }
  }

  @Override
  public String store(EncodedPicture picture) {
    String fileName = UUID.randomUUID().toString();
    store(fileName, picture);
    return fileName;
  }

  @Override
  public void store(String fileName, EncodedPicture picture) {
    try {
      Files.write(full(fileName), picture.full());
      Files.write(thumbnail(fileName), picture.thumbnail());
    } catch (IOException exception) {
      throw new UncheckedIOException("The picture cannot be written", exception);
    }
  }

  @Override
  public boolean holds(String fileName, EncodedPicture picture) {
    if (fileName == null || !Files.exists(full(fileName))) {
      return false;
    }
    try {
      return Arrays.equals(Files.readAllBytes(full(fileName)), picture.full());
    } catch (IOException exception) {
      throw new UncheckedIOException("The picture cannot be read", exception);
    }
  }

  @Override
  public boolean exists(String fileName) {
    return Files.exists(full(fileName)) && Files.exists(thumbnail(fileName));
  }

  @Override
  public Optional<Path> find(String file) {
    // Only the names this class writes are served: anything else, a path included, is unknown.
    if (!SERVED_FILE.matcher(file).matches()) {
      return Optional.empty();
    }
    return Optional.of(directory.resolve(file)).filter(Files::isRegularFile);
  }

  @Override
  public void deleteAfterCommit(Collection<String> fileNames) {
    List<String> names = fileNames.stream().filter(Objects::nonNull).toList();
    if (!TransactionSynchronizationManager.isSynchronizationActive()) {
      names.forEach(this::delete);
      return;
    }
    TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
      @Override
      public void afterCommit() {
        names.forEach(PictureStorageImpl.this::delete);
      }
    });
  }

  private void delete(String fileName) {
    try {
      Files.deleteIfExists(full(fileName));
      Files.deleteIfExists(thumbnail(fileName));
    } catch (IOException exception) {
      throw new UncheckedIOException("The picture cannot be deleted", exception);
    }
  }

  private Path full(String fileName) {
    return directory.resolve(fileName + ".jpg");
  }

  private Path thumbnail(String fileName) {
    return directory.resolve(fileName + "_thumb.jpg");
  }

  private BufferedImage read(byte[] image) throws IOException {
    try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(image))) {
      Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
      if (!readers.hasNext()) {
        throw new InvalidPictureException("Only JPEG and PNG pictures are accepted");
      }
      ImageReader reader = readers.next();
      try {
        reader.setInput(input);
        if (!ACCEPTED_FORMATS.contains(reader.getFormatName().toLowerCase())) {
          throw new InvalidPictureException("Only JPEG and PNG pictures are accepted");
        }
        if ((long) reader.getWidth(0) * reader.getHeight(0) > MAX_PIXELS) {
          throw new InvalidPictureException("The picture is too large");
        }
        return reader.read(0);
      } finally {
        reader.dispose();
      }
    }
  }

  private byte[] toJpeg(BufferedImage source, int maxDimension) throws IOException {
    double ratio = Math.min(1d, (double) maxDimension / Math.max(source.getWidth(), source.getHeight()));
    int width = Math.max(1, (int) Math.round(source.getWidth() * ratio));
    int height = Math.max(1, (int) Math.round(source.getHeight() * ratio));
    BufferedImage target = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
    Graphics2D graphics = target.createGraphics();
    graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
    // A transparent PNG is laid on white, JPEG having no transparency.
    graphics.drawImage(source.getScaledInstance(width, height, java.awt.Image.SCALE_SMOOTH), 0, 0, Color.WHITE, null);
    graphics.dispose();

    ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
    try (ImageOutputStream output = ImageIO.createImageOutputStream(bytes)) {
      ImageWriteParam parameters = writer.getDefaultWriteParam();
      parameters.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
      parameters.setCompressionQuality(QUALITY);
      writer.setOutput(output);
      writer.write(null, new IIOImage(target, null, null), parameters);
    } finally {
      writer.dispose();
    }
    return bytes.toByteArray();
  }
}
