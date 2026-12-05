import { inject, Injectable } from '@angular/core';
import { Store } from '@ngrx/store';
import { BehaviorSubject, Observable } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { AuthActions } from '../../auth/store/auth.actions';

@Injectable({ providedIn: 'root' })
export class SocketService {
  private store = inject(Store);
  private readonly socket: Socket = io('http://localhost:3000/realtime', {
    autoConnect: false,
    withCredentials: true,
    transports: ['websocket'],
  });

  private readonly connectedSubject = new BehaviorSubject<boolean>(false);
  readonly connected$ = this.connectedSubject.asObservable();
  private hasTriedRefresh = false;

  constructor() {
    this.socket.on('connect', () => {
      this.hasTriedRefresh = false;
      this.connectedSubject.next(true);
    });
    this.socket.on('disconnect', () => this.connectedSubject.next(false));
    this.socket.on('connect_error', () => {
      if (this.hasTriedRefresh) return;
      this.hasTriedRefresh = true;
      this.store.dispatch(AuthActions.restoreSession());
    });
  }

  connect() {
    if (!this.socket.connected) this.socket.connect();
  }

  disconnect() {
    this.socket.disconnect();
  }

  on<T>(event: string): Observable<T> {
    return new Observable<T>((subscriber) => {
      const handler = (data: T) => subscriber.next(data);
      this.socket.on(event, handler);
      return () => {
        this.socket.off(event, handler);
      };
    });
  }

  emit(event: string, payload: unknown) {
    this.socket.emit(event, payload);
  }

  joinTrip(tripId: number): Observable<void> {
    return new Observable<void>((subscriber) => {
      this.socket.timeout(5000).emit('trip:join', { tripId }, (err: Error | null) => {
        if (err) subscriber.error(err);
        else {
          subscriber.next();
          subscriber.complete();
        }
      });
    });
  }

  leaveTrip(tripId: number) {
    this.socket.emit('trip:leave', { tripId });
  }
}