package com.packages.backend.controller;

import com.packages.backend.service.PictureStorage;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PictureFileController.class)
@AutoConfigureMockMvc(addFilters = false)
@DisplayName("PictureFileController")
class PictureFileControllerTest {

  @Autowired
  private MockMvc mockMvc;

  @MockitoBean
  private PictureStorage pictureStorage;

  @Test
  @DisplayName("serves a stored picture and lets the browser keep it")
  void servesAStoredPicture(@TempDir Path directory) throws Exception {
    Path file = Files.write(directory.resolve("a.jpg"), new byte[]{1, 2});
    when(pictureStorage.find("a.jpg")).thenReturn(Optional.of(file));

    mockMvc.perform(get("/picture/file/a.jpg"))
      .andExpect(status().isOk())
      .andExpect(content().contentType("image/jpeg"))
      .andExpect(content().bytes(new byte[]{1, 2}))
      .andExpect(header().string("Cache-Control", "max-age=31536000, public, immutable"));
  }

  @Test
  @DisplayName("answers an unknown picture with a 404")
  void answersNotFoundForAnUnknownPicture() throws Exception {
    when(pictureStorage.find("b.jpg")).thenReturn(Optional.empty());

    mockMvc.perform(get("/picture/file/b.jpg"))
      .andExpect(status().isNotFound());
  }
}
