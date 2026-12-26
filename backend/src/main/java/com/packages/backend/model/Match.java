package com.packages.backend.model;

import com.packages.backend.model.entity.Message;
import com.packages.backend.model.dto.UserDTO;


public class Match {
  private UserDTO user;
  private Message lastMessage;

  public Match() {
  }

  public Match(UserDTO user, Message lastMessage) {
    this.user = user;
    this.lastMessage = lastMessage;
  }

  public UserDTO getUser() {
    return user;
  }

  public void setUser(UserDTO user) {
    this.user = user;
  }

  public Message getLastMessage() {
    return lastMessage;
  }

  public void setLastMessage(Message lastMessage) {
    this.lastMessage = lastMessage;
  }
}
