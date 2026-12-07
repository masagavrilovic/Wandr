import { createReducer, on } from "@ngrx/store";
import { toTripSummary, Trip, TripGroup, tripGroupOf, TripSummary } from "../trips.models";
import { EntityAdapter, EntityState, createEntityAdapter } from '@ngrx/entity';
import { CreateTripActions, DeleteTripActions, JoinTripActions, LeaveTripActions, LoadTripByIdActions, LoadTripsActions, UpdateTripActions } from "./trips.actions";
import { failedOp, initialOperation, loadingOp, OperationState, successOp } from "../../shared/store/operation-state";

export interface TripsState extends EntityState<TripSummary> {
    lists: Record<TripGroup, OperationState>;
    create: OperationState;
    join: OperationState;
    detail: OperationState;
    update: OperationState;
    remove: OperationState;
    leave: OperationState;

    detailTrip: Trip | null;
};

export const initialState: TripsState = {
    ids: [],
    entities: {},
    lists: { active: initialOperation, archived: initialOperation },
    create: initialOperation,
    join: initialOperation,
    detail: initialOperation,
    update: initialOperation,
    remove: initialOperation,
    leave: initialOperation,

    detailTrip: null,
};

export const adapter: EntityAdapter<TripSummary> = createEntityAdapter<TripSummary>({
    selectId: (trip: TripSummary) => trip.id,
    sortComparer: (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
});

export const tripsReducer = createReducer(
    initialState,
    on(LoadTripsActions.loadTrips, (state, { group }) => ({
        ...state,
        lists: { ...state.lists, [group]: loadingOp() },
    })),
    on(LoadTripsActions.loadTripsSuccess, (state, { trips, group }) => {
        const staleIds = (state.ids as number[]).filter(
            (id) => tripGroupOf(state.entities[id]!.status) === group
        );
        return adapter.upsertMany(
            trips,
            adapter.removeMany(staleIds, {
                ...state,
                lists: { ...state.lists, [group]: successOp() },
            })
        );
    }),
    on(LoadTripsActions.loadTripsFailure, (state, { group, error }) => ({
        ...state,
        lists: { ...state.lists, [group]: failedOp(error) },
    })),
    on(CreateTripActions.createTrip, (state) => ({
        ...state,
        create: loadingOp()
    })),
    on(CreateTripActions.createTripSuccess, (state, { trip }) => 
        adapter.upsertOne(toTripSummary(trip), {
            ...state,
            create: successOp(),
            detailTrip: trip
        })
    ),
    on(CreateTripActions.createTripFailure, (state, { error }) => ({
        ...state,
        create: failedOp(error)
    })),
    on(CreateTripActions.clearCreateError, (state) => ({
        ...state,
        create: initialOperation
    })),
    on(JoinTripActions.joinTrip, (state) => ({
        ...state,
        join: loadingOp()
    })),
    on(JoinTripActions.joinTripSuccess, (state, { trip }) =>
        adapter.upsertOne(toTripSummary(trip), {
            ...state,
            join: successOp(),
            detailTrip: trip
        })
    ),
    on(JoinTripActions.joinTripFailure, (state, { error }) => ({
        ...state,
        join: failedOp(error)
    })),
    on(JoinTripActions.resetJoinError, (state) => ({ 
        ...state, 
        join: initialOperation
    })),
    on(LoadTripByIdActions.loadTripById, (state, { id }) => ({
        ...state,
        detail: loadingOp(),
        detailTrip: state.detailTrip?.id === id ? state.detailTrip : null
    })),
    on(LoadTripByIdActions.loadTripByIdSuccess, (state, { trip }) =>
        adapter.upsertOne(toTripSummary(trip), {
            ...state,
            detail: successOp(),
            detailTrip: trip
        })
    ),
    on(LoadTripByIdActions.loadTripByIdFailure, (state, { error }) => ({
        ...state,
        detail: failedOp(error),
        detailTrip: null
    })),
    on(UpdateTripActions.updateTrip, (state) => ({
        ...state,
        update: loadingOp()
    })),
    on(UpdateTripActions.updateTripSuccess, (state, { trip }) => 
        adapter.upsertOne(toTripSummary(trip), {
            ...state,
            update: successOp(),
            detailTrip: trip
        })
    ),
    on(UpdateTripActions.updateTripFailure, (state, { error }) => ({
        ...state,
        update: failedOp(error)
    })),
    on(UpdateTripActions.clearUpdateError, (state) => ({
        ...state,
        update: initialOperation
    })),
    on(DeleteTripActions.deleteTrip, (state) => ({
        ...state,
        remove: loadingOp()
    })),
    on(DeleteTripActions.deleteTripSuccess, (state, { id }) =>
        adapter.removeOne(id, {
            ...state,
            remove: successOp(),
            detailTrip: state.detailTrip?.id === id ? null : state.detailTrip
        })
    ),
    on(DeleteTripActions.deleteTripFailure, (state, { error }) => ({
        ...state,
        remove: failedOp(error)
    })),
    on(DeleteTripActions.clearDeleteError, (state) => ({
        ...state,
        remove: initialOperation
    })),
    on(LeaveTripActions.leaveTrip, (state) => ({
        ...state,
        leave: loadingOp()
    })),
    on(LeaveTripActions.leaveTripSuccess, (state, { id }) =>
        adapter.removeOne(id, {
            ...state,
            leave: successOp(),
            detailTrip: state.detailTrip?.id === id ? null : state.detailTrip
        })
    ),
    on(LeaveTripActions.leaveTripFailure, (state, { error }) => ({
        ...state,
        leave: failedOp(error)
    })),
    on(LeaveTripActions.clearLeaveError, (state) => ({
        ...state,
        leave: initialOperation
    })),
);