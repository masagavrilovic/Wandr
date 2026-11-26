import { inject, Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, tap } from 'rxjs';
import { UserService } from '../user.service';
import { UserActions } from './user.actions';

@Injectable()
export class UserEffects {
  private actions$ = inject(Actions);
  private userService = inject(UserService);
  private router = inject(Router);

  updateProfile$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserActions.updateProfile),
      exhaustMap(({ payload, image }) =>
        this.userService.update(payload, image).pipe(
          map((user) => UserActions.updateProfileSuccess({ user })),
          catchError((error: HttpErrorResponse) =>
            of(UserActions.updateProfileFailure({ error: error.message })),
          ),
        ),
      ),
    ),
  );

  navigateAfterUpdate$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(UserActions.updateProfileSuccess),
        tap(() => this.router.navigate(['/dashboard'])),
      ),
    { dispatch: false },
  );
}