import { UserSummary } from "../user/user.models";

export interface ChatMessage {
  id: number;
  tripId: number;
  content: string | null;
  deleted: boolean;
  edited: boolean;
  createdAt: string;
  sender: UserSummary | null;
}

export interface ReadState {
  userId: number;
  lastReadMessageId: number;
}

export interface TripUnread {
  tripId: number;
  destination: string;
  unreadCount: number;
}

export interface MessageNotificationEvent {
  tripId: number;
  destination: string;
  messageId: number;
}