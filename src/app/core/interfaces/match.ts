import { Message } from './message';
import { User } from './user';

export interface Match {
  user: User;
  /** Preview of the conversation, absent while nothing has been written. */
  lastMessage?: Message | null;
}
