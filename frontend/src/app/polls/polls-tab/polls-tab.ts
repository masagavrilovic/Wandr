import { AsyncPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Store } from '@ngrx/store';
import { PollCard } from '../poll-card/poll-card';
import { PollForm } from '../poll-form/poll-form';
import { PollsPageActions } from '../store/polls.actions';
import { selectPollsActionError, selectPollsLoadError, selectPollsLoading, selectPollViews } from '../store/polls.selectors';

@Component({
  standalone: true,
  imports: [AsyncPipe, PollCard, PollForm],
  selector: 'app-polls-tab',
  templateUrl: './polls-tab.html',
})
export class PollsTab {
  private store = inject(Store);

  polls$ = this.store.select(selectPollViews);
  loading$ = this.store.select(selectPollsLoading);
  loadError$ = this.store.select(selectPollsLoadError);
  actionError$ = this.store.select(selectPollsActionError);

  showForm = signal(false);
  openCreateModal() {
    this.showForm.set(true);
  }
  
  vote(pollId: number, optionId: number): void {
    this.store.dispatch(PollsPageActions.vote({ pollId, optionId }));
  }

  removeVote(pollId: number): void {
    this.store.dispatch(PollsPageActions.removeVote({ pollId }));
  }

  remove(pollId: number): void {
    this.store.dispatch(PollsPageActions.remove({ pollId }));
  }

  dismissActionError(): void {
    this.store.dispatch(PollsPageActions.clearActionError());
  }
}