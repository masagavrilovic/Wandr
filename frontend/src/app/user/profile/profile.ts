import { Component, inject, OnInit, signal } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { take } from 'rxjs';
import { Topbar } from '../../shared/topbar/topbar';
import { selectUser, selectUserInitials } from '../../auth/store/auth.selectors';
import { UserActions } from '../store/user.actions';
import { selectUserError, selectUserSaving } from '../store/user.selectors';
import { ImageUrlPipe } from '../../trips/trips.pipes';

@Component({
  imports: [Topbar, ReactiveFormsModule, AsyncPipe, RouterLink, ImageUrlPipe],
  selector: 'app-profile',
  templateUrl: './profile.html',
})
export class Profile implements OnInit {
  private store = inject(Store);
  private fb = inject(FormBuilder);

  private initialValue = { firstName: '', lastName: '' };

  protected imagePreview = signal<string | null>(null);
  protected selectedImage = signal<File | null>(null);
  protected removeImage = signal(false);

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
      lastName !== this.initialValue.lastName ||
      this.selectedImage() !== null ||
      this.removeImage()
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
      this.imagePreview.set(user?.imagePath ?? null);
    });
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.selectedImage.set(file);
    this.removeImage.set(false);

    const reader = new FileReader();
    reader.onload = () => this.imagePreview.set(reader.result as string);
    reader.readAsDataURL(file);

    input.value = '';
  }

  onRemoveImage(): void {
    this.selectedImage.set(null);
    this.imagePreview.set(null);
    this.removeImage.set(true);
  }

  onSubmit(): void {
    if (!this.canSave) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const { firstName, lastName } = this.profileForm.getRawValue();
    this.store.dispatch(
      UserActions.updateProfile({
        payload: {
          firstName: firstName!,
          lastName: lastName!,
          removeImage: this.removeImage(),
        },
        image: this.selectedImage() ?? undefined,
      }),
    );
  }
}