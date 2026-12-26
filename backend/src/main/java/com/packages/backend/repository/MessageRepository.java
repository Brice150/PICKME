package com.packages.backend.repository;

import com.packages.backend.model.entity.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {
  /**
   * Finds a message from its identifier.
   *
   * @param id identifier of the message
   * @return the matching message, or an empty optional when none exists
   */
  Optional<Message> findMessageById(Long id);

  @Query(
    "SELECT DISTINCT m FROM Message m" +
      " WHERE (m.fkSender = :connectedId AND m.fkReceiver = :userId)" +
      " OR (m.fkSender = :userId AND m.fkReceiver = :connectedId)" +
      " ORDER BY m.date ASC"
  )
  List<Message> getUserMessagesByFk(@Param("connectedId") Long connectedId, @Param("userId") Long userId);

  /**
   * Finds, for each conversation of a user, its latest message still holding a content and its
   * latest deleted one: at most two identifiers per direction, however long the conversation is.
   */
  @Query(
    "SELECT MAX(m.id) FROM Message m" +
      " WHERE (m.fkSender = :connectedId OR m.fkReceiver = :connectedId)" +
      " AND m.content IS NOT NULL" +
      " GROUP BY m.fkSender, m.fkReceiver"
  )
  List<Long> getLatestReadableMessageIds(@Param("connectedId") Long connectedId);

  @Query(
    "SELECT MAX(m.id) FROM Message m" +
      " WHERE (m.fkSender = :connectedId OR m.fkReceiver = :connectedId)" +
      " AND m.content IS NULL" +
      " GROUP BY m.fkSender, m.fkReceiver"
  )
  List<Long> getLatestDeletedMessageIds(@Param("connectedId") Long connectedId);

  default List<Message> getLatestMessagesByUser(Long connectedId) {
    List<Long> ids = new ArrayList<>(getLatestReadableMessageIds(connectedId));
    ids.addAll(getLatestDeletedMessageIds(connectedId));
    return findAllById(ids);
  }

  @Transactional
  @Modifying
  @Query(
    "DELETE FROM Message m" +
      " WHERE (m.fkSender = :connectedId AND m.fkReceiver = :userId)" +
      " OR (m.fkSender = :userId AND m.fkReceiver = :connectedId)"
  )
  void deleteMessagesByFk(@Param("connectedId") Long connectedId, @Param("userId") Long userId);
}
