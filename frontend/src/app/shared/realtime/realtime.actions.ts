import { createActionGroup, emptyProps, props } from '@ngrx/store';

export const RealtimeActions = createActionGroup({
  source: 'Realtime',
  events: {
    'Enter': props<{ tripId: number }>(),
    'Leave': emptyProps(),
    'Joined': props<{ tripId: number }>(),
    'Join Failed': props<{ tripId: number, error: string }>(),
  },
});