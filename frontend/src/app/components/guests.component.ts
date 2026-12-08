import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HotelOpsService } from '../services/hotel-ops.service';

@Component({
  selector: 'app-guests',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h2>Guest Directory</h2>
      <p>Search and manage guests automatically registered through room bookings.</p>
    </div>

    <div class="card">
      <h3>Registered Guests ({{ filteredGuests.length }})</h3>
      <p class="card-subtitle">Filter by guest name, 10-digit mobile number, or guest code.</p>
      <input
        type="text"
        placeholder="Search by name, mobile, or code..."
        [(ngModel)]="searchTerm"
        (input)="applyFilter()"
        style="max-width: 360px; margin-bottom: 12px;">

      <div class="alert-success" *ngIf="successMessage">{{ successMessage }}</div>
      <div class="alert-error" *ngIf="errorMessage">{{ errorMessage }}</div>

      <table>
        <tr>
          <th>Guest Code</th>
          <th>Full Name</th>
          <th>Mobile</th>
          <th>Email</th>
          <th>ID Proof</th>
          <th>Actions</th>
        </tr>
        <tr *ngFor="let g of filteredGuests">
          <td><span class="badge badge-blue">{{ g.guestCode }}</span></td>
          <td><strong>{{ g.fullName }}</strong></td>
          <td>{{ g.phone }}</td>
          <td>{{ g.email }}</td>
          <td>{{ g.identityType }} ({{ g.identityReference }})</td>
          <td>
            <button type="button" class="btn btn-primary btn-sm" (click)="editGuest(g)">Edit Name</button>
            <button type="button" class="btn btn-danger btn-sm" (click)="removeGuest(g.guestId)">Delete</button>
          </td>
        </tr>
      </table>
    </div>
  `
})
export class GuestsComponent implements OnInit {
  guests: any[] = [];
  filteredGuests: any[] = [];
  searchTerm = '';
  successMessage = '';
  errorMessage = '';

  constructor(private api: HotelOpsService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadGuests();
  }

  loadGuests(): void {
    this.api.getGuests().subscribe((data: any[]) => {
      this.guests = data;
      this.applyFilter();
      this.cdr.detectChanges();
    });
  }

  applyFilter(): void {
    const q = this.searchTerm.trim().toLowerCase();
    this.filteredGuests = !q
      ? [...this.guests]
      : this.guests.filter(g =>
          (g.fullName || '').toLowerCase().includes(q) ||
          (g.phone || '').toLowerCase().includes(q) ||
          (g.guestCode || '').toLowerCase().includes(q)
        );
  }

  editGuest(g: any): void {
    this.successMessage = '';
    this.errorMessage = '';
    const updatedName = prompt('Enter updated full name:', g.fullName);
    if (!updatedName || !updatedName.trim()) return;
    if (!/^[A-Za-z ]{2,60}$/.test(updatedName.trim())) {
      this.errorMessage = 'Full Name must be 2–60 letters and spaces only.';
      this.cdr.detectChanges();
      return;
    }

    this.api.updateGuest(g.guestId, { fullName: updatedName.trim() }).subscribe({
      next: () => {
        this.successMessage = 'Guest name updated!';
        this.loadGuests();
      },
      error: (err: any) => {
        this.errorMessage = err.error?.message || 'Error updating guest.';
        this.cdr.detectChanges();
      }
    });
  }

  removeGuest(id: number): void {
    this.successMessage = '';
    this.errorMessage = '';
    this.api.deleteGuest(id).subscribe({
      next: () => {
        this.successMessage = 'Guest deleted.';
        this.loadGuests();
      },
      error: (err: any) => {
        this.errorMessage = err.error?.message || 'Cannot delete guest with active reservations.';
        this.cdr.detectChanges();
      }
    });
  }
}