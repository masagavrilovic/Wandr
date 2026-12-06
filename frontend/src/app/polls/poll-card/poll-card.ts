import { DatePipe } from '@angular/common';
import { Component, inject, Input, signal } from '@angular/core';
import { PollView } from '../polls.models';
import { Store } from '@ngrx/store';
import { Avatar } from '../../shared/avatar/avatar';
import { PollsPageActions } from '../store/polls.actions';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';

@Component({
  standalone: true,
  imports: [DatePipe, Avatar, ConfirmDialog],
  selector: 'app-poll-card',
  templateUrl: './poll-card.html',
})
export class PollCard {
  @Input({ required: true }) poll!: PollView;
  private store = inject(Store);

  showVoters = signal(false);
  showDeleteModal = signal(false);

  toggleVoters(): void {
    this.showVoters.set(!this.showVoters());
  }

  vote(pollId: number, optionId: number, isMine: boolean): void {
    this.store.dispatch(
      isMine
        ? PollsPageActions.removeVote({ pollId })
        : PollsPageActions.vote({ pollId, optionId }),
    );
  }

  confirmDelete(): void {
    this.store.dispatch(PollsPageActions.remove({ pollId: this.poll.id }));
    this.showDeleteModal.set(false);
  }
}