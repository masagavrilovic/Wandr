import { createFeatureSelector, createSelector } from '@ngrx/store';
import { RealtimeState } from './realtime.reducer';

export interface RoomSession {
  tripId: number;
  joinCount: number;
}

export const realtimeFeature = createFeatureSelector<RealtimeState>('realtime');

export const selectRoomSession = createSelector(
  realtimeFeature,
  (state): RoomSession | null =>
    state.room.status === 'success' && state.tripId !== null
      ? { tripId: state.tripId, joinCount: state.joinCount }
      : null,
);