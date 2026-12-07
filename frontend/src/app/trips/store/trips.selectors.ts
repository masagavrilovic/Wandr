import { createFeatureSelector, createSelector } from "@ngrx/store";
import { adapter, TripsState } from "./trips.reducer";
import { Trip, TripStatus } from "../trips.models";
import { UserSummary } from "../../user/user.models";
import { selectRouteParam } from "../../shared/store/router.selectors";
import { selectCurrentUserId } from "../../auth/store/auth.selectors";

export const tripsFeature = createFeatureSelector<TripsState>('trips');

const { selectAll, selectEntities, selectIds, selectTotal } = adapter.getSelectors(tripsFeature);
export const selectAllTrips = selectAll;
export const selectTripEntities = selectEntities;
export const selectTripIds = selectIds;
export const selectTripsTotal = selectTotal;

export const selectTripsLoading = createSelector(tripsFeature, (state) => state.lists.active.status === 'loading');
export const selectTripsError = createSelector(tripsFeature, (state) => state.lists.active.error);

export const selectArchivedLoadStatus = createSelector(tripsFeature, (state) => state.lists.archived.status);
export const selectArchivedLoading = createSelector(tripsFeature, (state) => state.lists.archived.status === 'loading');
export const selectArchivedError = createSelector(tripsFeature, (state) => state.lists.archived.error);
export const selectArchivedLoaded = createSelector(tripsFeature, (state) => state.lists.archived.status === 'success');

export const selectActiveTrips = createSelector(
  selectAllTrips,
  (trips) => trips.filter(trip => trip.status === TripStatus.PLANNING || trip.status === TripStatus.ONGOING)
);

export const selectActiveTripsCount = createSelector(selectActiveTrips, (trips) => trips.length);

export const selectArchivedTrips = createSelector(
  selectAllTrips,
  (trips) => trips.filter(trip => trip.status === TripStatus.CANCELED || trip.status === TripStatus.FINISHED)
);

export const selectHeroTrip = createSelector(
  selectActiveTrips,
  (trips) => {
    const ongoing = trips.filter(t => t.status === TripStatus.ONGOING);
    if (ongoing.length > 0) return ongoing[0];
    const planning = trips.filter(t => t.status === TripStatus.PLANNING);
    return planning[0] ?? null;
  }
);

export const selectActiveTripsWithoutHero = createSelector(
  selectActiveTrips,
  selectHeroTrip,
  (trips, hero) => (hero ? trips.filter(t => t.id !== hero.id) : trips)
);

export const selectTripCreating = createSelector(tripsFeature, (state) => state.create.status === 'loading');
export const selectTripCreatingError = createSelector(tripsFeature, (state) => state.create.error);

export const selectTripJoining = createSelector(tripsFeature, (state) => state.join.status === 'loading');
export const selectTripJoiningError = createSelector(tripsFeature, (state) => state.join.error);

export const selectDetailTrip = createSelector(tripsFeature, (state) => state.detailTrip);
export const selectTripLoadingByIdError = createSelector(tripsFeature, (state) => state.detail.error);
export const selectTripDetailPending = createSelector(tripsFeature, (state) => state.detail.status === 'idle' || state.detail.status === 'loading');

export const selectTripUpdating = createSelector(tripsFeature, (state) => state.update.status === 'loading');
export const selectUpdateTripError = createSelector(tripsFeature, (state) => state.update.error);

export const selectTripDeleting = createSelector(tripsFeature, (state) => state.remove.status === 'loading');
export const selectDeleteTripError = createSelector(tripsFeature, (state) => state.remove.error);

export const selectTripLeaving = createSelector(tripsFeature, (state) => state.leave.status === 'loading');
export const selectLeaveTripError = createSelector(tripsFeature, (state) => state.leave.error);

export const selectSelectedTripId = createSelector(
  selectRouteParam('id'),
  (raw): number | null => {
    if (raw === undefined || raw === null) return null;
    const id = Number(raw);
    return Number.isInteger(id) && id > 0 ? id : null;
  }
);

export const selectSelectedTrip = createSelector(
  selectDetailTrip,
  selectSelectedTripId,
  (trip, id): Trip | null => (trip !== null && id !== null && trip.id === id ? trip : null)
);

export const selectSelectedTripBaseCurrency = createSelector(
  selectSelectedTrip,
  (trip): string | null => trip?.baseCurrency ?? null
);

export const selectSelectedTripMembers = createSelector(
  selectSelectedTrip,
  (trip): UserSummary[] => trip?.members ?? [] as UserSummary[]
);

export const selectIsCurrentUserOwner = createSelector(
  selectSelectedTrip,
  selectCurrentUserId,
  (trip, userId): boolean => trip != null && userId != null && trip.ownerId === userId
);