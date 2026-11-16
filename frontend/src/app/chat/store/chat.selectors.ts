import { createFeatureSelector, createSelector } from '@ngrx/store';
import { NotificationsState } from './chat.reducer';

export const selectNotificationsState = createFeatureSelector<NotificationsState>('notifications');

export const selectActiveChatTripId = createSelector(
  selectNotificationsState,
  (s) => s.activeChatTripId,
);

export const selectUnreadItems = createSelector(selectNotificationsState, (s) => s.unread);
export const selectTotalUnread = createSelector(selectUnreadItems, (items) => items.reduce((sum, i) => sum + i.count, 0));