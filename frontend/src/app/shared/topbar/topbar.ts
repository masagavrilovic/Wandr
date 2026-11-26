import { Component, inject, signal } from '@angular/core';
import { Store } from '@ngrx/store';
import { Router, RouterLink } from '@angular/router';
import { selectUserFullName, selectUserImagePath, selectUserInitials } from '../../auth/store/auth.selectors';
import { AuthActions } from '../../auth/store/auth.actions';
import { selectTotalUnread, selectUnreadItems } from '../../chat/store/chat.selectors';
import { Avatar } from '../avatar/avatar';
import { AsyncPipe } from '@angular/common';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [RouterLink, Avatar, AsyncPipe],
  templateUrl: './topbar.html'
})
export class Topbar {
  private store = inject(Store);
  private router = inject(Router);

  fullName = this.store.selectSignal(selectUserFullName);
  initials = this.store.selectSignal(selectUserInitials);
  imagePath$ = this.store.select(selectUserImagePath);
  isMenuOpen = signal(false);

  unreadItems = this.store.selectSignal(selectUnreadItems);
  totalUnread = this.store.selectSignal(selectTotalUnread);
  isNotificationsOpen = signal(false);

  toggleNotifications() {
    this.isNotificationsOpen.update((v) => !v);
    this.isMenuOpen.set(false);
  }

  closeNotifications() {
    this.isNotificationsOpen.set(false);
  }

  toggleMenu() {
    this.isMenuOpen.update(state => !state);
  }

  logout() {
    this.isMenuOpen.set(false);
    this.store.dispatch(AuthActions.logout());
  }

  profile() {
    this.isMenuOpen.set(false);
    this.router.navigate(['/profile']);
  }
}
