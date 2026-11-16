import { createReducer, on } from '@ngrx/store';
import { AuthActions } from '../../auth/store/auth.actions';
import { NotificationsActions } from './chat.actions';

export interface UnreadEntry {
  tripId: number;
  destination: string;
  count: number;
}

export interface NotificationsState {
  unread: UnreadEntry[];
  activeChatTripId: number | null;
}

const initialState: NotificationsState = {
  unread: [],
  activeChatTripId: null,
};

export const notificationsReducer = createReducer(
  initialState,
  on(NotificationsActions.loadUnreadSuccess, (state, { unread }) => ({
    ...state,
    unread: unread
      .filter((u) => u.tripId !== state.activeChatTripId)
      .map((u) => ({ tripId: u.tripId, destination: u.destination, count: u.unreadCount })),
  })),
  on(NotificationsActions.messageReceived, (state, { tripId, destination }) => {
    if (tripId === state.activeChatTripId) return state;
    const exists = state.unread.some((u) => u.tripId === tripId);
    return {
      ...state,
      unread: exists
        ? state.unread.map((u) => (u.tripId === tripId ? { ...u, count: u.count + 1 } : u))
        : [...state.unread, { tripId, destination, count: 1 }],
    };
  }),
  on(NotificationsActions.tripRead, (state, { tripId }) => ({
    ...state,
    unread: state.unread.filter((u) => u.tripId !== tripId),
  })),
  on(NotificationsActions.chatOpened, (state, { tripId }) => ({
    ...state,
    activeChatTripId: tripId,
    unread: state.unread.filter((u) => u.tripId !== tripId),
  })),
  on(NotificationsActions.chatClosed, (state, { tripId }) =>
    state.activeChatTripId === tripId ? { ...state, activeChatTripId: null } : state,
  ),
  on(AuthActions.logoutSuccess, AuthActions.sessionExpired, () => initialState),
);