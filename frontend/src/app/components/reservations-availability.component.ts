import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HotelOpsService } from '../services/hotel-ops.service';

interface RoomChoice {
  roomTypeName: string;
  roomNumber: string;
}

@Component({
  selector: 'app-reservations-availability',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h2>Reservations & Room Availability</h2>
      <p>Select a step below to check open rooms, create a new booking, or manage check-ins and check-outs.</p>
    </div>

    <div class="sub-tabs">
      <button type="button" [class.active-tab]="activeTab === 'book'" (click)="activeTab = 'book'">
        1. + Create New Booking
      </button>
      <button type="button" [class.active-tab]="activeTab === 'list'" (click)="activeTab = 'list'">
        2. Manage Bookings ({{ reservations.length }})
      </button>
      <button type="button" [class.active-tab]="activeTab === 'availability'" (click)="activeTab = 'availability'">
        3. Check Date Availability
      </button>
    </div>

    <!-- TAB 1: CREATE RESERVATION -->
    <div class="card" *ngIf="activeTab === 'book'">
      <h3>New Direct Room Booking</h3>
      <p class="card-subtitle">Enter guest contact details including Gmail/Email, choose rooms, and select stay dates.</p>
      <div class="form-grid">
        <label>Reservation Number *
          <input type="text" placeholder="RES-2026-015" maxlength="13" [(ngModel)]="newRes.reservationNumber">
        </label>
        <label>Guest Full Name *
          <input type="text" placeholder="Letters & spaces only" maxlength="60" [(ngModel)]="newRes.guestName">
        </label>
        <label>Mobile Number *
          <input type="tel" placeholder="10-digit mobile (6-9...)" maxlength="10" [(ngModel)]="newRes.mobileNumber">
        </label>
        <label>Email (Gmail) *
          <input type="email" placeholder="e.g. name@gmail.com" maxlength="100" [(ngModel)]="newRes.email">
        </label>
        <label>Number of Rooms *
          <input
            type="number"
            min="1"
            max="10"
            [(ngModel)]="newRes.numberOfRooms"
            (ngModelChange)="syncRoomSelections($event)">
        </label>
        <label>Check-In Date *
          <input type="date" [min]="today" [(ngModel)]="newRes.checkInDate">
        </label>
        <label>Check-Out Date *
          <input type="date" [min]="newRes.checkInDate" [(ngModel)]="newRes.checkOutDate">
        </label>
        <label>Total Guests *
          <input type="number" min="1" max="20" [(ngModel)]="newRes.guestCount">
        </label>
      </div>

      <!-- DYNAMIC ROOM TYPE + ROOM NUMBER SELECTORS FOR EACH REQUESTED ROOM -->
      <div class="room-selection-box">
        <h4>Select Room Type & Room Number for Each Room ({{ roomSelections.length }})</h4>
        <div class="room-row" *ngFor="let sel of roomSelections; let i = index">
          <span class="room-label">Room {{ i + 1 }}</span>

          <label>Room Type *
            <select [(ngModel)]="sel.roomTypeName" (ngModelChange)="onRoomTypeChange(i, $event)">
              <option value="" disabled>Choose Room Type</option>
              <option *ngFor="let rt of roomTypes" [value]="rt.typeName">
                {{ rt.typeName }} (₹{{ rt.baseRate }}/night)
              </option>
            </select>
          </label>

          <label>Room Number *
            <select [(ngModel)]="sel.roomNumber">
              <option value="" disabled>Choose Room #</option>
              <option *ngFor="let r of getRoomsByType(sel.roomTypeName)" [value]="r.roomNumber">
                Room {{ r.roomNumber }} (Floor {{ r.floor }} — {{ r.roomStatus }})
              </option>
            </select>
          </label>
        </div>
      </div>

      <button type="button" class="btn btn-primary" (click)="bookRoom()" style="margin-top: 16px;">
        Confirm Booking
      </button>
      <div class="alert-error" *ngIf="errorMessage">{{ errorMessage }}</div>
      <div class="alert-success" *ngIf="successMessage">{{ successMessage }}</div>
    </div>

    <!-- TAB 2: MANAGE RESERVATIONS -->
    <div class="card" *ngIf="activeTab === 'list'">
      <h3>All Reservations</h3>
      <p class="card-subtitle">Check guests in upon arrival or check them out to trigger room cleaning.</p>
      <div class="alert-success" *ngIf="successMessage">{{ successMessage }}</div>
      <table>
        <tr>
          <th>Res #</th>
          <th>Guest</th>
          <th>Mobile</th>
          <th>Email</th>
          <th>Room #</th>
          <th>Stay Dates</th>
          <th>Total</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
        <tr *ngFor="let res of reservations">
          <td><strong>{{ res.reservationNumber }}</strong></td>
          <td>{{ res.guest?.fullName }}</td>
          <td>{{ res.guest?.phone || 'N/A' }}</td>
          <td>{{ res.guest?.email || 'N/A' }}</td>
          <td><strong>{{ res.room?.roomNumber }}</strong></td>
          <td>{{ res.checkInDate }} → {{ res.checkOutDate }}</td>
          <td>₹{{ res.totalAmount }}</td>
          <td>
            <span class="badge" [ngClass]="getBookingBadge(res.bookingStatus)">{{ res.bookingStatus }}</span>
          </td>
          <td>
            <button type="button" class="btn btn-primary btn-sm" *ngIf="res.bookingStatus === 'Confirmed'" (click)="checkIn(res)">Check In</button>
            <button type="button" class="btn btn-warning btn-sm" *ngIf="res.bookingStatus !== 'CheckedOut'" (click)="checkOut(res)">Check Out</button>
            <button type="button" class="btn btn-danger btn-sm" (click)="remove(res.reservationId)">Delete</button>
          </td>
        </tr>
      </table>
    </div>

    <!-- TAB 3: CHECK AVAILABILITY -->
    <div class="card" *ngIf="activeTab === 'availability'">
      <h3>Search Available Rooms by Date Range</h3>
      <p class="card-subtitle">Booked rooms overlapping the selected dates are automatically excluded.</p>
      <div class="form-grid" style="max-width: 650px;">
        <label>Check-In Date
          <input type="date" [(ngModel)]="fromDate" [min]="today">
        </label>
        <label>Check-Out Date
          <input type="date" [(ngModel)]="toDate" [min]="fromDate">
        </label>
        <button type="button" class="btn btn-primary" (click)="checkAvailability()">Search Rooms</button>
      </div>

      <div class="alert-info" *ngIf="availabilityMessage">{{ availabilityMessage }}</div>

      <table *ngIf="availableRooms.length > 0">
        <tr>
          <th>Room #</th>
          <th>Floor</th>
          <th>Category</th>
          <th>Rate / Night</th>
          <th>Action</th>
        </tr>
        <tr *ngFor="let r of availableRooms">
          <td><strong>{{ r.roomNumber }}</strong></td>
          <td>Floor {{ r.floor }}</td>
          <td>{{ r.roomType?.typeName }}</td>
          <td>₹{{ r.roomType?.baseRate }}</td>
          <td>
            <button type="button" class="btn btn-success btn-sm" (click)="selectRoomForBooking(r)">
              Book This Room
            </button>
          </td>
        </tr>
      </table>
    </div>
  `,
  styles: [`
    .room-selection-box {
      margin-top: 18px;
      padding: 16px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
    }
    .room-selection-box h4 {
      margin: 0 0 12px 0;
      font-size: 15px;
      color: #1e3a8a;
    }
    .room-row {
      display: grid;
      grid-template-columns: 90px repeat(auto-fit, minmax(210px, 1fr));
      gap: 12px;
      align-items: end;
      padding: 10px 0;
      border-bottom: 1px dashed #cbd5e1;
    }
    .room-row:last-child { border-bottom: none; }
    .room-label {
      font-weight: 700;
      color: #2563eb;
      padding-bottom: 10px;
    }
  `]
})
export class ReservationsAvailabilityComponent implements OnInit {
  activeTab: 'book' | 'list' | 'availability' = 'book';
  today = new Date().toISOString().split('T')[0];
  fromDate = '2026-12-10';
  toDate = '2026-12-12';

  roomTypes: any[] = [];
  allRooms: any[] = [];
  availableRooms: any[] = [];
  reservations: any[] = [];
  roomSelections: RoomChoice[] = [{ roomTypeName: '', roomNumber: '' }];

  availabilityMessage = '';
  successMessage = '';
  errorMessage = '';

  newRes = {
    reservationNumber: 'RES-2026-015',
    guestName: '',
    mobileNumber: '',
    email: '',
    numberOfRooms: 1,
    checkInDate: '2026-12-15',
    checkOutDate: '2026-12-17',
    guestCount: 2
  };

  constructor(private api: HotelOpsService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadRoomTypesAndRooms();
    this.loadReservations();
    this.checkAvailability();
  }

  loadRoomTypesAndRooms(): void {
    this.api.getRoomTypes().subscribe((types: any[]) => {
      this.roomTypes = types;
      this.api.getRooms().subscribe((rooms: any[]) => {
        this.allRooms = rooms;
        this.syncRoomSelections(this.newRes.numberOfRooms);
        this.cdr.detectChanges();
      });
    });
  }

  getRoomsByType(typeName: string): any[] {
    if (!typeName) return this.allRooms;
    return this.allRooms.filter(r => r.roomType?.typeName === typeName);
  }

  syncRoomSelections(countInput: number): void {
    const count = Math.max(1, Math.min(10, Number(countInput) || 1));
    while (this.roomSelections.length < count) {
      const defaultType = this.roomTypes[0]?.typeName || '';
      const matchingRooms = this.getRoomsByType(defaultType);
      const unusedRoom = matchingRooms.find(
        r => !this.roomSelections.some(sel => sel.roomNumber === r.roomNumber)
      ) || matchingRooms[0];
      this.roomSelections.push({
        roomTypeName: defaultType,
        roomNumber: unusedRoom ? unusedRoom.roomNumber : ''
      });
    }
    if (this.roomSelections.length > count) {
      this.roomSelections = this.roomSelections.slice(0, count);
    }
    if (this.roomSelections[0] && !this.roomSelections[0].roomTypeName && this.roomTypes.length > 0) {
      const defaultType = this.roomTypes[0].typeName;
      const firstRoom = this.getRoomsByType(defaultType)[0];
      this.roomSelections[0] = {
        roomTypeName: defaultType,
        roomNumber: firstRoom ? firstRoom.roomNumber : ''
      };
    }
  }

  onRoomTypeChange(index: number, newTypeName: string): void {
    const matchingRooms = this.getRoomsByType(newTypeName);
    const unusedRoom = matchingRooms.find(
      r => !this.roomSelections.some((sel, idx) => idx !== index && sel.roomNumber === r.roomNumber)
    ) || matchingRooms[0];
    this.roomSelections[index].roomNumber = unusedRoom ? unusedRoom.roomNumber : '';
  }

  getBookingBadge(status: string): string {
    if (status === 'Confirmed') return 'badge-blue';
    if (status === 'CheckedIn') return 'badge-green';
    return 'badge-gray';
  }

  selectRoomForBooking(room: any): void {
    this.newRes.numberOfRooms = 1;
    this.roomSelections = [{
      roomTypeName: room.roomType?.typeName || '',
      roomNumber: room.roomNumber
    }];
    this.newRes.checkInDate = this.fromDate;
    this.newRes.checkOutDate = this.toDate;
    this.activeTab = 'book';
  }

  checkAvailability(): void {
    this.availabilityMessage = '';
    if (!this.fromDate || !this.toDate || this.toDate <= this.fromDate) {
      this.availableRooms = [];
      this.availabilityMessage = 'Check-Out Date must be after Check-In Date.';
      this.cdr.detectChanges();
      return;
    }
    this.api.getAvailableRooms(this.fromDate, this.toDate).subscribe({
      next: (data: any[]) => {
        this.availableRooms = data;
        this.availabilityMessage = `${data.length} room(s) available from ${this.fromDate} to ${this.toDate}.`;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.availableRooms = [];
        this.availabilityMessage = err.error?.message || 'Failed to check room availability.';
        this.cdr.detectChanges();
      }
    });
  }

  loadReservations(): void {
    this.api.getReservations().subscribe((data: any[]) => {
      this.reservations = data;
      this.cdr.detectChanges();
    });
  }

  private validateReservation(): string | null {
    if (!/^RES-\d{4}-\d{3,4}$/i.test(this.newRes.reservationNumber.trim())) {
      return 'Reservation # must match format RES-YYYY-NNN (e.g., RES-2026-015).';
    }
    if (!/^[A-Za-z ]{2,60}$/.test(this.newRes.guestName.trim())) {
      return 'Guest Name must be 2–60 letters and spaces only.';
    }
    if (!/^[6-9]\d{9}$/.test(this.newRes.mobileNumber.trim())) {
      return 'Mobile Number must be a valid 10-digit number starting with 6–9.';
    }
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(this.newRes.email.trim())) {
      return 'Please enter a valid Email address (e.g., name@gmail.com).';
    }
    if (this.roomSelections.length < 1 || this.roomSelections.length > 10) {
      return 'Number of Rooms must be between 1 and 10.';
    }
    const chosenNumbers = new Set<string>();
    for (let i = 0; i < this.roomSelections.length; i++) {
      const sel = this.roomSelections[i];
      if (!sel.roomTypeName || !sel.roomNumber) {
        return `Please select both Room Type and Room Number for Room ${i + 1}.`;
      }
      if (chosenNumbers.has(sel.roomNumber)) {
        return `Room ${sel.roomNumber} is selected more than once. Choose distinct rooms.`;
      }
      chosenNumbers.add(sel.roomNumber);
    }
    if (!this.newRes.checkInDate || !this.newRes.checkOutDate || this.newRes.checkOutDate <= this.newRes.checkInDate) {
      return 'Check-Out Date must be strictly after Check-In Date.';
    }
    if (this.newRes.guestCount < 1 || this.newRes.guestCount > 20) {
      return 'Total Guests must be between 1 and 20.';
    }
    return null;
  }

  bookRoom(): void {
    this.successMessage = '';
    this.errorMessage = '';

    const validationError = this.validateReservation();
    if (validationError) {
      this.errorMessage = validationError;
      this.cdr.detectChanges();
      return;
    }

    const payload = {
      reservationNumber: this.newRes.reservationNumber.trim().toUpperCase(),
      guestName: this.newRes.guestName.trim(),
      mobileNumber: this.newRes.mobileNumber.trim(),
      email: this.newRes.email.trim().toLowerCase(),
      roomNumbers: this.roomSelections.map(s => s.roomNumber),
      checkInDate: this.newRes.checkInDate,
      checkOutDate: this.newRes.checkOutDate,
      guestCount: Number(this.newRes.guestCount)
    };

    this.api.createDirectReservation(payload).subscribe({
      next: (createdList: any[]) => {
        this.successMessage = `Booked ${createdList.length} room(s) successfully for ${payload.guestName}!`;
        const nextNum = Math.floor(100 + Math.random() * 900);
        this.newRes.reservationNumber = `RES-2026-${nextNum}`;
        this.newRes.guestName = '';
        this.newRes.mobileNumber = '';
        this.newRes.email = '';
        this.newRes.numberOfRooms = 1;
        this.syncRoomSelections(1);
        this.loadReservations();
        this.checkAvailability();
        this.activeTab = 'list';
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.errorMessage = err.error?.message || 'Error creating reservation.';
        this.cdr.detectChanges();
      }
    });
  }

  checkIn(res: any): void {
    this.successMessage = '';
    this.errorMessage = '';
    const payload = {
      reservationNumber: res.reservationNumber,
      guest: { guestId: res.guest.guestId },
      room: { roomId: res.room.roomId },
      checkInDate: res.checkInDate,
      checkOutDate: res.checkOutDate,
      guestCount: res.guestCount,
      bookingStatus: 'CheckedIn'
    };
    this.api.updateReservation(res.reservationId, payload).subscribe(() => {
      this.successMessage = `Guest checked in to Room ${res.room?.roomNumber}.`;
      this.loadReservations();
      this.cdr.detectChanges();
    });
  }

  checkOut(res: any): void {
    this.successMessage = '';
    this.errorMessage = '';
    const payload = {
      reservationNumber: res.reservationNumber,
      guest: { guestId: res.guest.guestId },
      room: { roomId: res.room.roomId },
      checkInDate: res.checkInDate,
      checkOutDate: res.checkOutDate,
      guestCount: res.guestCount,
      bookingStatus: 'CheckedOut'
    };
    this.api.updateReservation(res.reservationId, payload).subscribe(() => {
      this.successMessage = `Checked out Room ${res.room?.roomNumber}. Housekeeping task created automatically.`;
      this.loadReservations();
      this.checkAvailability();
      this.cdr.detectChanges();
    });
  }

  remove(id: number): void {
    this.successMessage = '';
    this.errorMessage = '';
    this.api.deleteReservation(id).subscribe(() => {
      this.loadReservations();
      this.checkAvailability();
    });
  }
}