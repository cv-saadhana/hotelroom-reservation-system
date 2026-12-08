import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HotelOpsService } from '../services/hotel-ops.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2>Hotel Operations Dashboard</h2>

    <div class="kpi-grid" *ngIf="summary">
      <div class="kpi"><span>Total Rooms</span><strong>{{ summary.totalRooms }}</strong></div>
      <div class="kpi"><span>Occupied Rooms</span><strong>{{ summary.occupiedRooms }}</strong></div>
      <div class="kpi"><span>Ready Rooms</span><strong>{{ summary.readyRooms }}</strong></div>
      <div class="kpi warn"><span>Rooms Requiring Cleaning</span><strong>{{ summary.cleaningRooms }}</strong></div>
      <div class="kpi"><span>Active Reservations</span><strong>{{ summary.activeReservations }}</strong></div>
      <div class="kpi"><span>Pending Housekeeping</span><strong>{{ summary.pendingTasks }}</strong></div>
    </div>

    <div class="card">
      <h3>Rooms Requiring Cleaning</h3>
      <p *ngIf="cleaningRooms.length === 0">All rooms are clean and ready.</p>
      <table *ngIf="cleaningRooms.length > 0">
        <tr><th>Room #</th><th>Room Type</th><th>Current Status</th></tr>
        <tr *ngFor="let r of cleaningRooms">
          <td><strong>{{ r.roomNumber }}</strong></td>
          <td>{{ r.roomType?.typeName }}</td>
          <td>{{ r.roomStatus }}</td>
        </tr>
      </table>
    </div>

    <div class="card">
      <h3>Live Room Occupancy & Status</h3>
      <table>
        <tr><th>Room #</th><th>Type</th><th>Rate / Night</th><th>Status</th></tr>
        <tr *ngFor="let r of rooms">
          <td><strong>{{ r.roomNumber }}</strong></td>
          <td>{{ r.roomType?.typeName }}</td>
          <td>₹{{ r.roomType?.baseRate }}</td>
          <td>{{ r.roomStatus }}</td>
        </tr>
      </table>
    </div>
  `,
  styles: [`
    .kpi-grid { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
    .kpi { border: 1px solid #ccc; border-radius: 6px; padding: 12px 16px; min-width: 150px; display: flex; flex-direction: column; }
    .kpi span { font-size: 12px; color: #555; }
    .kpi strong { font-size: 22px; margin-top: 4px; }
    .kpi.warn { border-color: #d9534f; }
    .card { border: 1px solid #ddd; padding: 14px; margin-bottom: 16px; border-radius: 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
  `]
})
export class DashboardComponent implements OnInit {
  summary: any = null;
  rooms: any[] = [];
  cleaningRooms: any[] = [];

  constructor(private api: HotelOpsService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.api.getDashboard().subscribe((data: any) => {
      this.summary = data;
      this.cdr.detectChanges();
    });
    this.api.getRooms().subscribe((data: any[]) => {
      this.rooms = data;
      this.cleaningRooms = data.filter(r => r.roomStatus === 'Cleaning');
      this.cdr.detectChanges();
    });
  }
}