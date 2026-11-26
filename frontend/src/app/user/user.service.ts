import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { UpdateUserPayload, UserSummary } from "./user.models";

@Injectable({ providedIn: 'root'})
export class UserService {
    private http = inject(HttpClient);
    private baseUrl = 'http://localhost:3000/user';

    update(payload: UpdateUserPayload, image?: File): Observable<UserSummary> {
        const formData = new FormData();
        if (payload.firstName !== undefined) formData.append('firstName', payload.firstName);
        if (payload.lastName !== undefined) formData.append('lastName', payload.lastName);
        if (payload.removeImage) formData.append('removeImage', 'true');
        if (image) formData.append('image', image);

        return this.http.patch<UserSummary>(this.baseUrl, formData);
    }
}