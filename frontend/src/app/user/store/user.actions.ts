import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { UpdateUserPayload, UserSummary } from '../user.models';

export const UserActions = createActionGroup({
  source: 'User',
  events: {
    'Update Profile': props<{ payload: UpdateUserPayload, image?: File }>(),
    'Update Profile Success': props<{ user: UserSummary }>(),
    'Update Profile Failure': props<{ error: string }>(),
    'Clear Error': emptyProps(),
  },
});