package com.packages.backend.service.impl;

import com.packages.backend.model.entity.Notification;
import com.packages.backend.model.entity.User;
import com.packages.backend.repository.NotificationRepository;
import com.packages.backend.service.NotificationService;
import com.packages.backend.service.NotificationStream;
import com.packages.backend.service.UserService;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Date;
import java.util.List;

@Service
public class NotificationServiceImpl implements NotificationService {

  // Number of notifications displayed in the menu.
  private static final int NOTIFICATION_PAGE_SIZE = 6;
  // Size of the column: a notification quotes the start of a message, which can be longer.
  private static final int CONTENT_MAX_LENGTH = 255;

  private final NotificationRepository notificationRepository;
  private final UserService userService;
  private final NotificationStream notificationStream;

  public NotificationServiceImpl(NotificationRepository notificationRepository, UserService userService, NotificationStream notificationStream) {
    this.notificationRepository = notificationRepository;
    this.userService = userService;
    this.notificationStream = notificationStream;
  }

  @Override
  public List<Notification> getAllUserNotifications() {
    User connectedUser = userService.getConnectedUser();
    return notificationRepository.getAllUserNotifications(connectedUser.getId(), PageRequest.of(0, NOTIFICATION_PAGE_SIZE));
  }

  @Override
  @Transactional
  public void markUserNotificationsAsSeen() {
    User connectedUser = userService.getConnectedUser();
    List<Notification> notifications = connectedUser.getNotifications();
    notifications.forEach(notification -> notification.setSeen(true));
    notificationRepository.saveAll(notifications);
  }

  @Override
  public void sendNotification(String content, String link, Long userId) {
    sendNotification(content, link, userService.getUserById(userId));
  }

  @Override
  public void sendNotification(String content, String link, User user) {
    notificationRepository.save(new Notification(preview(content), link, new Date(), false, user));
    // The receiver is told right away when they are listening, instead of finding out on their
    // next poll.
    notificationStream.publish(user.getId());
  }

  private String preview(String content) {
    if (content == null || content.length() <= CONTENT_MAX_LENGTH) {
      return content;
    }
    int end = CONTENT_MAX_LENGTH - 1;
    // Never cuts an emoji in two.
    if (Character.isHighSurrogate(content.charAt(end - 1))) {
      end--;
    }
    return content.substring(0, end) + "\u2026";
  }
}
