import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { UpdateUserPayload, UserSummary } from "./user.models";

@Injectable({ providedIn: 'root'})
export class UserService {
    private http = inject(HttpClient);
    private baseUrl = 'http://localhost:3000/user';

    update(payload: UpdateUserPayload): Observable<UserSummary> {
        return this.http.patch<UserSummary>(`${this.baseUrl}`, payload);
    }

}