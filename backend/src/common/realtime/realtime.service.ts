import { Injectable } from '@nestjs/common';
import { Namespace } from 'socket.io';

export const tripRoom = (tripId: number) => `trip:${tripId}`;
export const userRoom = (userId: number) => `user:${userId}`;

@Injectable()
export class RealtimeService {
  private namespace?: Namespace;

  attach(namespace: Namespace): void {
    this.namespace = namespace;
  }

  emitToTrip(tripId: number, event: string, payload: unknown): void {
    this.namespace?.to(tripRoom(tripId)).emit(event, payload);
  }

  emitToUser(userId: number, event: string, payload: unknown): void {
    this.namespace?.to(userRoom(userId)).emit(event, payload);
  }

  emitToUsers(userIds: number[], event: string, payload: unknown): void {
    if (!userIds.length) return;
    this.namespace?.to(userIds.map(userRoom)).emit(event, payload);
  }
}