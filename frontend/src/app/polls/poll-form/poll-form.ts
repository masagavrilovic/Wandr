import { AsyncPipe } from '@angular/common';
import { Component, EventEmitter, inject, Output } from '@angular/core';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { selectPollCreateError, selectPollCreating } from '../store/polls.selectors';
import { PollsApiActions, PollsPageActions } from '../store/polls.actions';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CreatePollPayload } from '../polls.models';
import { ReactiveFormsModule, FormBuilder, FormControl, Validators } from '@angular/forms';

const MIN_OPTIONS = 1;
const MAX_OPTIONS = 10;

@Component({
  imports: [ReactiveFormsModule, AsyncPipe],
  selector: 'app-poll-form',
  templateUrl: './poll-form.html',
})
export class PollForm {
  @Output() closed = new EventEmitter<void>();

  readonly minOptions = MIN_OPTIONS;
  readonly maxOptions = MAX_OPTIONS;

  private fb = inject(FormBuilder);
  private store = inject(Store);
  private actions$ = inject(Actions);

  isSaving$ = this.store.select(selectPollCreating);
  error$ = this.store.select(selectPollCreateError);

  pollForm = this.fb.group({
    question: ['', [Validators.required, Validators.maxLength(200)]],
    options: this.fb.array<FormControl<string | null>>(
      Array.from({ length: MIN_OPTIONS }, () => this.createOption())
    ),
  });

  createOption(): FormControl<string | null> {
    return this.fb.control('', [Validators.required, Validators.maxLength(100)]);
  }

  constructor() {
    this.actions$
      .pipe(ofType(PollsApiActions.createSuccess), takeUntilDestroyed())
      .subscribe(() => {
        this.closed.emit();
      });
  }

  onSubmit(): void {
    if (this.pollForm.invalid) {
      this.pollForm.markAllAsTouched();
      return;
    }

    const { question, options } = this.pollForm.getRawValue();
    const payload: CreatePollPayload = {
      question: question!,
      options: options.filter((o) => o !== null),
    };
    this.store.dispatch(PollsPageActions.create({ payload }));
  }

  close(isSaving?: boolean | null): void {
    if (!isSaving) {
      this.closed.emit();
    }
  }

  addOption(): void {
    if (this.pollForm.controls.options.length < MAX_OPTIONS) {
      this.pollForm.controls.options.push(this.createOption());
    }
  }

  removeOption(index: number): void {
    if (this.pollForm.controls.options.length > MIN_OPTIONS) {
      this.pollForm.controls.options.removeAt(index);
    }
  }
}