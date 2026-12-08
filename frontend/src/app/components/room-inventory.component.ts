import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HotelOpsService } from '../services/hotel-ops.service';

@Component({
  selector: 'app-rooms-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h2>Room Types & Floor Inventory</h2>
      <p>Switch between managing rooms and defining room categories.</p>
    </div>

    <div class="sub-tabs">
      <button type="button" [class.active-tab]="activeTab === 'rooms'" (click)="activeTab = 'rooms'">
        1. Rooms & Floor Setup ({{ rooms.length }})
      </button>
      <button type="button" [class.active-tab]="activeTab === 'types'" (click)="activeTab = 'types'">
        2. Room Categories & Rates ({{ roomTypes.length }})
      </button>
    </div>

    <!-- TAB 1: ROOMS -->
    <div *ngIf="activeTab === 'rooms'">
      <div class="card">
        <h3>Add New Room</h3>
        <p class="card-subtitle">Specify the room number, floor level, room category, and initial status.</p>
        <div class="form-grid">
          <label>Room Number *
            <input type="text" placeholder="e.g. 505" [(ngModel)]="newRoom.roomNumber">
          </label>
          <label>Floor Number *
            <input type="number" min="1" max="50" placeholder="e.g. 5" [(ngModel)]="newRoom.floor">
          </label>
          <label>Room Category *
            <select [(ngModel)]="selectedRoomType">
              <option [ngValue]="null" disabled>Select Category</option>
              <option *ngFor="let rt of roomTypes" [ngValue]="rt">
                {{ rt.typeName }} (₹{{ rt.baseRate }}/night)
              </option>
            </select>
          </label>
          <label>Initial Status *
            <select [(ngModel)]="newRoom.roomStatus">
              <option value="Available">Available (Ready)</option>
              <option value="Cleaning">Cleaning</option>
              <option value="OutOfService">OutOfService</option>
            </select>
          </label>
          <button type="button" class="btn btn-primary" (click)="addRoom()">+ Add Room</button>
        </div>
        <div class="alert-error" *ngIf="roomError">{{ roomError }}</div>
        <div class="alert-success" *ngIf="roomSuccess">{{ roomSuccess }}</div>
      </div>

      <div class="card">
        <h3>All Rooms in Hotel</h3>
        <table>
          <tr>
            <th>Room #</th>
            <th>Floor</th>
            <th>Category</th>
            <th>Rate / Night</th>
            <th>Current Status</th>
            <th>Quick Status Update</th>
          </tr>
          <tr *ngFor="let r of rooms">
            <td><strong>{{ r.roomNumber }}</strong></td>
            <td>Floor {{ r.floor }}</td>
            <td>{{ r.roomType?.typeName }}</td>
            <td>₹{{ r.roomType?.baseRate }}</td>
            <td>
              <span class="badge" [ngClass]="getStatusBadge(r.roomStatus)">
                {{ r.roomStatus === 'Available' ? 'Available (Ready)' : r.roomStatus }}
              </span>
            </td>
            <td>
              <button type="button" class="btn btn-success btn-sm" (click)="setStatus(r.roomId, 'Available')">Set Ready</button>
              <button type="button" class="btn btn-warning btn-sm" (click)="setStatus(r.roomId, 'Cleaning')">Needs Cleaning</button>
            </td>
          </tr>
        </table>
      </div>
    </div>

    <!-- TAB 2: ROOM TYPES -->
    <div *ngIf="activeTab === 'types'">
      <div class="card">
        <h3>Create Room Category</h3>
        <p class="card-subtitle">Define room tiers and nightly base rates.</p>
        <div class="form-grid">
          <label>Category Name *
            <input type="text" placeholder="e.g. Executive Suite" [(ngModel)]="newType.typeName">
          </label>
          <label>Nightly Rate (₹) *
            <input type="number" min="500" placeholder="e.g. 5500" [(ngModel)]="newType.baseRate">
          </label>
          <label>Max Guests
            <input type="number" min="1" max="10" [(ngModel)]="newType.maxOccupancy">
          </label>
          <button type="button" class="btn btn-primary" (click)="addRoomType()">+ Save Category</button>
        </div>
        <div class="alert-error" *ngIf="typeError">{{ typeError }}</div>
        <div class="alert-success" *ngIf="typeSuccess">{{ typeSuccess }}</div>
      </div>

      <div class="card">
        <h3>Configured Room Categories</h3>
        <table>
          <tr><th>Category Name</th><th>Nightly Rate</th><th>Max Guests</th></tr>
          <tr *ngFor="let rt of roomTypes">
            <td><strong>{{ rt.typeName }}</strong></td>
            <td>₹{{ rt.baseRate }}</td>
            <td>{{ rt.maxOccupancy || 2 }}</td>
          </tr>
        </table>
      </div>
    </div>
  `
})
export class RoomsInventoryComponent implements OnInit {
  activeTab: 'rooms' | 'types' = 'rooms';
  roomTypes: any[] = [];
  rooms: any[] = [];
  selectedRoomType: any = null;

  newType = { typeName: '', baseRate: 4500, maxOccupancy: 2 };
  newRoom = { roomNumber: '', floor: 1, roomStatus: 'Available' };

  typeSuccess = '';
  typeError = '';
  roomSuccess = '';
  roomError = '';

  constructor(private api: HotelOpsService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.api.getRoomTypes().subscribe((data: any[]) => {
      this.roomTypes = data;
      if (data.length > 0 && !this.selectedRoomType) {
        this.selectedRoomType = data[0];
      }
      this.cdr.detectChanges();
    });
    this.api.getRooms().subscribe((data: any[]) => {
      this.rooms = data;
      this.cdr.detectChanges();
    });
  }

  getStatusBadge(status: string): string {
    const s = (status || '').toLowerCase();
    if (s === 'available') return 'badge-green';
    if (s === 'occupied') return 'badge-blue';
    if (s === 'cleaning') return 'badge-amber';
    return 'badge-red';
  }

  addRoomType(): void {
    this.typeSuccess = '';
    this.typeError = '';
    if (!this.newType.typeName.trim() || Number(this.newType.baseRate) <= 0) {
      this.typeError = 'Valid Category Name and positive Nightly Rate are required.';
      this.cdr.detectChanges();
      return;
    }
    this.api.createRoomType(this.newType).subscribe({
      next: () => {
        this.typeSuccess = `Category "${this.newType.typeName}" saved!`;
        this.newType = { typeName: '', baseRate: 4500, maxOccupancy: 2 };
        this.loadAll();
      },
      error: (err: any) => {
        this.typeError = err.error?.message || 'Error creating category.';
        this.cdr.detectChanges();
      }
    });
  }

  addRoom(): void {
    this.roomSuccess = '';
    this.roomError = '';
    if (!this.newRoom.roomNumber.trim() || !this.selectedRoomType) {
      this.roomError = 'Room Number and Room Category are required.';
      this.cdr.detectChanges();
      return;
    }
    if (!this.newRoom.floor || Number(this.newRoom.floor) < 1) {
      this.roomError = 'Floor Number must be 1 or higher.';
      this.cdr.detectChanges();
      return;
    }
    const payload = {
      roomNumber: this.newRoom.roomNumber.trim(),
      floor: Number(this.newRoom.floor),
      roomStatus: this.newRoom.roomStatus,
      roomType: this.selectedRoomType
    };
    this.api.createRoom(payload).subscribe({
      next: () => {
        this.roomSuccess = `Room ${payload.roomNumber} (Floor ${payload.floor}) added successfully!`;
        this.newRoom = { roomNumber: '', floor: 1, roomStatus: 'Available' };
        this.loadAll();
      },
      error: (err: any) => {
        this.roomError = err.error?.message || 'Error creating room.';
        this.cdr.detectChanges();
      }
    });
  }

  setStatus(roomId: number, status: string): void {
    this.roomSuccess = '';
    this.roomError = '';
    this.api.updateRoomStatus(roomId, status).subscribe({
      next: () => {
        this.roomSuccess = `Room status updated to ${status === 'Available' ? 'Available (Ready)' : status}!`;
        this.loadAll();
      },
      error: (err: any) => {
        this.roomError = err.error?.message || 'Error updating room status.';
        this.cdr.detectChanges();
      }
    });
  }
}