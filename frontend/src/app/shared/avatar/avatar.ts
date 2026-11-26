import { Component, computed, input } from '@angular/core';
import { ImageUrlPipe } from '../../trips/trips.pipes';

@Component({
  selector: 'app-avatar',
  standalone: true,
  imports: [ImageUrlPipe],
  templateUrl: './avatar.html'
})
export class Avatar {
  imagePath = input<string | null | undefined>(null);
  initials = input<string>('');
  size = input<number>(32);

  fontSize = computed(() => Math.round(this.size() * 0.38));
}