import { Component, inject, OnInit } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { take } from 'rxjs';
import { Topbar } from '../../shared/topbar/topbar';
import { selectUser, selectUserInitials } from '../../auth/store/auth.selectors';
import { UserActions } from '../store/user.actions';
import { selectUserError, selectUserSaving } from '../store/user.selectors';

@Component({
  imports: [Topbar, ReactiveFormsModule, AsyncPipe, RouterLink],
  selector: 'app-profile',
  templateUrl: './profile.html',
})
export class Profile implements OnInit {
  private store = inject(Store);
  private fb = inject(FormBuilder);

  private initialValue = { firstName: '', lastName: '' };

  profileForm = this.fb.group({
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
  });

  user$ = this.store.select(selectUser);
  initials$ = this.store.select(selectUserInitials);
  saving$ = this.store.select(selectUserSaving);
  error$ = this.store.select(selectUserError);

  get hasChanges(): boolean {
    const { firstName, lastName } = this.profileForm.getRawValue();
    return (
      firstName !== this.initialValue.firstName ||
      lastName !== this.initialValue.lastName
    );
  }

  get canSave(): boolean {
    return this.profileForm.valid && this.hasChanges;
  }

  ngOnInit(): void {
    this.store.dispatch(UserActions.clearError());

    this.user$.pipe(take(1)).subscribe((user) => {
      this.initialValue = {
        firstName: user?.firstName ?? '',
        lastName: user?.lastName ?? '',
      };
      this.profileForm.patchValue(this.initialValue);
    });
  }

  onSubmit(): void {
    if (!this.canSave) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const { firstName, lastName } = this.profileForm.getRawValue();
    this.store.dispatch(
      UserActions.updateProfile({
        payload: { firstName: firstName!, lastName: lastName! },
      }),
    );
  }
}