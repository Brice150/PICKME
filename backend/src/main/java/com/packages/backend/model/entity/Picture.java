package com.packages.backend.model.entity;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;
import java.io.Serializable;

@Entity
@Table(name = "pictures")
public class Picture implements Serializable {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(nullable = false, updatable = false)
  private Long id;
  // Name of the file holding the picture, never exposed as such: the client reads the addresses.
  @JsonIgnore
  private String fileName;
  private Boolean isMainPicture;
  @ManyToOne(optional = false)
  @JsonBackReference(value = "pictures")
  private User fkUser;

  public Picture() {
  }

  public Picture(String fileName, Boolean isMainPicture, User fkUser) {
    this.fileName = fileName;
    this.isMainPicture = isMainPicture;
    this.fkUser = fkUser;
  }

  public Long getId() {
    return id;
  }

  public void setId(Long id) {
    this.id = id;
  }

  public String getFileName() {
    return fileName;
  }

  public void setFileName(String fileName) {
    this.fileName = fileName;
  }

  /**
   * Address of the picture, relative to the root of the API.
   */
  @Transient
  public String getUrl() {
    return fileName == null ? null : "/picture/file/" + fileName + ".jpg";
  }

  /**
   * Address of the small version of the picture, used by the lists.
   */
  @Transient
  public String getThumbnailUrl() {
    return fileName == null ? null : "/picture/file/" + fileName + "_thumb.jpg";
  }

  public Boolean getIsMainPicture() {
    return isMainPicture;
  }

  public void setIsMainPicture(Boolean mainPicture) {
    isMainPicture = mainPicture;
  }

  public User getFkUser() {
    return fkUser;
  }

  public void setFkUser(User fkUser) {
    this.fkUser = fkUser;
  }
}

