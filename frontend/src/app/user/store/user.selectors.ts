import { createFeatureSelector, createSelector } from '@ngrx/store';
import { UserState, userFeatureKey } from './user.reducer';

export const selectUserState = createFeatureSelector<UserState>(userFeatureKey);

export const selectUpdating = createSelector(selectUserState, (state) => state.updating);
export const selectUserSaving = createSelector(selectUpdating, (op) => op.status === 'loading');
export const selectUserError = createSelector(selectUpdating, (op) => op.error);