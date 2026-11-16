import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { TripUnread } from '../chat.models';

export const NotificationsActions = createActionGroup({
  source: 'Notifications',
  events: {
    'Load Unread': emptyProps(),
    'Load Unread Success': props<{ unread: TripUnread[] }>(),
    'Load Unread Failure': emptyProps(),
    'Message Received': props<{ tripId: number; destination: string }>(),
    'Trip Read': props<{ tripId: number }>(),
    'Chat Opened': props<{ tripId: number }>(),
    'Chat Closed': props<{ tripId: number }>(),
  },
});