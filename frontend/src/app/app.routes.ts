import { Routes } from '@angular/router';
import { HomeComponent } from './components/home.component';
import { DashboardComponent } from './components/dashboard.component';
import { RoomsInventoryComponent } from './components/room-inventory.component';
import { GuestsComponent } from './components/guests.component';
import { ReservationsAvailabilityComponent } from './components/reservations-availability.component';
import { HousekeepingTasksComponent } from './components/housekeeping-tasks.component';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: HomeComponent },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'rooms', component: RoomsInventoryComponent },
  { path: 'guests', component: GuestsComponent },
  { path: 'reservations', component: ReservationsAvailabilityComponent },
  { path: 'housekeeping', component: HousekeepingTasksComponent }
];