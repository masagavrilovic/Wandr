import { createReducer, on } from '@ngrx/store';
import { RealtimeActions } from './realtime.actions';
import { OperationState, initialOperation, loadingOp, successOp, failedOp } from '../store/operation-state';

export interface RealtimeState {
  tripId: number | null;
  room: OperationState;
  joinCount: number;
}

export const initialState: RealtimeState = {
  tripId: null,
  room: initialOperation,
  joinCount: 0,
};

export const realtimeReducer = createReducer(
  initialState,
  on(RealtimeActions.enter, (_, { tripId }) => ({
    tripId,
    room: loadingOp(),
    joinCount: 0,
  })),
  on(RealtimeActions.leave, () => initialState),
  on(RealtimeActions.joined, (state, { tripId }) =>
    state.tripId === tripId
      ? { ...state, room: successOp(), joinCount: state.joinCount + 1 }
      : state,
  ),
  on(RealtimeActions.joinFailed, (state, { tripId, error }) =>
    state.tripId === tripId ? { ...state, room: failedOp(error) } : state,
  ),
);