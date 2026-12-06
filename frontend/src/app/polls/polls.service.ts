import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CreatePollPayload, Poll, PollDeletedEvent, PollVotedEvent, PollVoteRemovedEvent } from './polls.models';
import { PaginatedResponse } from '../shared/pagination.models';

@Injectable({ providedIn: 'root' })
export class PollsService {
    private http = inject(HttpClient);
    private baseUrl = 'http://localhost:3000/poll';

    getAll(tripId: number, limit?: number, cursor?: number | null): Observable<PaginatedResponse<Poll>> {
        let params = new HttpParams();
        if (limit) params = params.set('limit', limit);
        if (cursor) params = params.set('cursor', cursor);
        return this.http.get<PaginatedResponse<Poll>>(`${this.baseUrl}/${tripId}`, { params });
    }

    create(tripId: number, payload: CreatePollPayload): Observable<Poll> {
        return this.http.post<Poll>(`${this.baseUrl}/${tripId}`, payload);
    }

    vote(tripId: number, pollId: number, optionId: number): Observable<PollVotedEvent> {
        return this.http.put<PollVotedEvent>(`${this.baseUrl}/${tripId}/vote/${pollId}`, { optionId });
    }

    removeVote(tripId: number, pollId: number): Observable<PollVoteRemovedEvent> {
        return this.http.delete<PollVoteRemovedEvent>(`${this.baseUrl}/${tripId}/vote/${pollId}`);
    }

    remove(tripId: number, pollId: number): Observable<PollDeletedEvent> {
        return this.http.delete<PollDeletedEvent>(`${this.baseUrl}/${tripId}/${pollId}`);
    }
}