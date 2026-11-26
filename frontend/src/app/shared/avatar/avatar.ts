import { Component, computed, input } from '@angular/core';
import { ImageUrlPipe } from '../../trips/trips.pipes';

@Component({
  selector: 'app-avatar',
  standalone: true,
  imports: [ImageUrlPipe],
  template: `
    @if (imagePath()) {
      <img
        [src]="imagePath()! | imageUrl"
        [style.width.px]="size()"
        [style.height.px]="size()"
        class="rounded-full object-cover shrink-0"
        alt=""
      />
    } @else {
      <div
        [style.width.px]="size()"
        [style.height.px]="size()"
        [style.fontSize.px]="fontSize()"
        class="rounded-full bg-primary text-white flex items-center justify-center font-medium select-none shrink-0"
        aria-hidden="true"
      >
        {{ initials() }}
      </div>
    }
  `,
})
export class Avatar {
  imagePath = input<string | null | undefined>(null);
  initials = input<string>('');
  size = input<number>(32);

  fontSize = computed(() => Math.round(this.size() * 0.38));
}