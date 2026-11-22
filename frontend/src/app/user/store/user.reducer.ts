import { createReducer, on } from '@ngrx/store';
import { UserActions } from './user.actions';
import { failedOp, initialOperation, loadingOp, OperationState, successOp } from '../../shared/store/operation-state';

export const userFeatureKey = 'user';

export interface UserState {
  updating: OperationState;
}

const initialState: UserState = {
  updating: initialOperation
};

export const userReducer = createReducer(
  initialState,
  on(UserActions.updateProfile, (state) => ({
    ...state,
    updating: loadingOp()
  })),
  on(UserActions.updateProfileSuccess, (state) => ({
    ...state,
    updating: successOp()
  })),
  on(UserActions.updateProfileFailure, (state, { error }) => ({
    ...state,
    updating: failedOp(error)
  })),
  on(UserActions.clearError, (state) => ({ 
    ...state,
    updating: initialOperation
  })),
);