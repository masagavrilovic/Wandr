import { createFeatureSelector, createSelector } from '@ngrx/store';
import { AuthState } from './auth.reducer';

export const selectAuthState = createFeatureSelector<AuthState>('auth');

export const selectUser = createSelector(selectAuthState, (state) => state.user);
export const selectInitialized = createSelector(selectAuthState, (state) => state.initialized);
export const selectIsAuthenticated = createSelector(selectUser, (user) => !!user);

export const selectLogin = createSelector(selectAuthState, (state) => state.login);
export const selectRegister = createSelector(selectAuthState, (state) => state.register);

export const selectLoginLoading = createSelector(selectLogin, (op) => op.status === 'loading');
export const selectLoginError = createSelector(selectLogin, (op) => op.error);

export const selectRegisterLoading = createSelector(selectRegister, (op) => op.status === 'loading');
export const selectRegisterError = createSelector(selectRegister, (op) => op.error);

export const selectUserFullName = createSelector(selectUser, (user) => user ? `${user.firstName} ${user.lastName}` : '');
export const selectUserInitials = createSelector(selectUser, (user) => user ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() : '');
export const selectCurrentUserId = createSelector(selectUser, (user): number | null => user?.id ?? null);
export const selectUserImagePath = createSelector(selectUser, (user) => user?.imagePath ?? null);