import { Component, inject, signal } from '@angular/core';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { TripSummary } from '../../trips.models';
import {
  selectActiveTripsWithoutHero, selectArchivedError, selectArchivedLoaded, selectArchivedLoading,
  selectArchivedTrips, selectHeroTrip, selectTripsError, selectTripsLoading,
} from '../../store/trips.selectors';
import { ArchiveActions } from '../../store/trips.actions';
import { TripCard } from '../trip-card/trip-card';
import { AsyncPipe } from '@angular/common';
import { HeroTripCard } from '../hero-trip-card/hero-trip-card';

@Component({
  imports: [TripCard, HeroTripCard, AsyncPipe],
  standalone: true,
  selector: 'app-trip-card-list',
  templateUrl: './trip-card-list.html',
})
export class TripCardList {
  private readonly store = inject(Store);
  heroTrip$: Observable<TripSummary | null> = this.store.select(selectHeroTrip);
  activeTrips$: Observable<TripSummary[]> = this.store.select(selectActiveTripsWithoutHero);
  isLoading$: Observable<boolean> = this.store.select(selectTripsLoading);
  error$: Observable<string | null> = this.store.select(selectTripsError);

  archivedTrips$: Observable<TripSummary[]> = this.store.select(selectArchivedTrips);
  archivedLoading$: Observable<boolean> = this.store.select(selectArchivedLoading);
  archivedError$: Observable<string | null> = this.store.select(selectArchivedError);
  archivedLoaded$: Observable<boolean> = this.store.select(selectArchivedLoaded);

  showArchivedTrips = signal(false);

  toggleArchive(): void {
    this.showArchivedTrips.update((value) => !value);
    if (this.showArchivedTrips()) this.store.dispatch(ArchiveActions.opened());
  }

  retryArchive(): void {
    this.store.dispatch(ArchiveActions.opened());
  }
}