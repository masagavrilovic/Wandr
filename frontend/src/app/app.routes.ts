import { Routes } from '@angular/router';
import { Login } from './auth/login/login';
import { Dashboard } from './trips/pages/dashboard/dashboard';
import { Register } from './auth/register/register';
import { authGuard, guestGuard } from './auth/auth.guards';
import { CreateTrip } from './trips/pages/create-trip/create-trip';
import { LandingPage } from './landing-page/landing-page';
import { TripOverview } from './trips/pages/trip-overview/trip-overview';
import { ItineraryMap } from './activities/itinerary-map/itinerary-map';
import { PackingListTab } from './packing-list/packing-list-tab/packing-list-tab';
import { BudgetTab } from './budget/budget-tab/budget-tab';
import { NotesTab } from './notes/notes-tab/notes-tab';
import { ChatTab } from './chat/chat-tab/chat-tab';
import { Profile } from './user/profile/profile';
import { PollsTab } from './polls/polls-tab/polls-tab';

export const routes: Routes = [
    { path: '', component: LandingPage, canActivate: [guestGuard] },
    { path: 'login', component: Login, canActivate: [guestGuard] },
    { path: 'register', component: Register, canActivate: [guestGuard] },
    { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
    { path: 'create-trip', component: CreateTrip, canActivate: [authGuard] },
    { 
        path: 'trips/:id', 
        component: TripOverview, 
        canActivate: [authGuard],
        children: [
                { path: '', redirectTo: 'itinerary', pathMatch: 'full' },
                { path: 'itinerary', component: ItineraryMap },
                { path: 'packing-list', component: PackingListTab },
                { path: 'expense-list', component: BudgetTab },
                { path: 'notes', component: NotesTab },
                { path: 'chat', component: ChatTab },
                { path: 'polls', component: PollsTab },
            ] 
    },
    { path: 'profile', component: Profile, canActivate: [authGuard] },
];
