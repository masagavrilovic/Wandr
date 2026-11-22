import { createReducer, on } from '@ngrx/store';
import { AuthActions } from './auth.actions';
import { User } from '../auth.models';
import { UserActions } from '../../user/store/user.actions';
import { failedOp, initialOperation, loadingOp, OperationState, successOp } from '../../shared/store/operation-state';

export interface AuthState {
  user: User | null;
  login: OperationState;
  register: OperationState;
  initialized: boolean;
}

const initialState: AuthState = {
  user: null,
  login: initialOperation,
  register: initialOperation,
  initialized: false,
};

export const authReducer = createReducer(
  initialState,

  on(AuthActions.login, (state) => ({
    ...state,
    login: loadingOp(),
  })),
  on(AuthActions.loginSuccess, (state, { user }) => ({
    ...state,
    user,
    login: successOp(),
  })),
  on(AuthActions.loginFailure, (state, { error }) => ({
    ...state,
    login: failedOp(error),
  })),

  on(AuthActions.register, (state) => ({
    ...state,
    register: loadingOp(),
  })),
  on(AuthActions.registerSuccess, (state, { user }) => ({
    ...state,
    user,
    register: successOp(),
  })),
  on(AuthActions.registerFailure, (state, { error }) => ({
    ...state,
    register: failedOp(error),
  })),

  on(AuthActions.sessionRestored, (state, { user }) => ({
    ...state,
    user,
    initialized: true,
  })),
  on(AuthActions.sessionRestoreFailed, (state) => ({
    ...state,
    user: null,
    initialized: true,
  })),
  on(AuthActions.logoutSuccess, AuthActions.sessionExpired, () => ({
    ...initialState,
    initialized: true,
  })),

  on(AuthActions.clearError, (state) => ({
    ...state,
    login: initialOperation,
    register: initialOperation,
  })),

  on(UserActions.updateProfileSuccess, (state, { user }) => ({
    ...state,
    user: state.user ? { ...state.user, ...user } : state.user,
  })),
);