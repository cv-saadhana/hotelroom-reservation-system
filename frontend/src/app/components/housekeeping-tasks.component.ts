import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HotelOpsService } from '../services/hotel-ops.service';

@Component({
  selector: 'app-housekeeping-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h2>Housekeeping & Room Readiness</h2>
      <p>Assign cleaning tasks and mark them completed to set rooms back to Available (Ready).</p>
    </div>

    <div class="sub-tabs">
      <button type="button" [class.active-tab]="activeTab === 'tasks'" (click)="activeTab = 'tasks'">
        1. Cleaning Task Board ({{ tasks.length }})
      </button>
      <button type="button" [class.active-tab]="activeTab === 'status'" (click)="activeTab = 'status'">
        2. Live Room Status View ({{ rooms.length }})
      </button>
    </div>

    <!-- TAB 1: HOUSEKEEPING TASKS -->
    <div *ngIf="activeTab === 'tasks'">
      <div class="card">
        <h3>Assign Cleaning Task</h3>
        <div class="form-grid">
          <label>Room Number *
            <select [(ngModel)]="newTask.roomId">
              <option *ngFor="let r of rooms" [value]="r.roomId">
                Room {{ r.roomNumber }} ({{ r.roomType?.typeName }})
              </option>
            </select>
          </label>
          <label>Task Date *
            <input type="date" [(ngModel)]="newTask.taskDate">
          </label>
          <label>Cleaning Type *
            <select [(ngModel)]="newTask.taskType">
              <option value="TurnoverCleaning">TurnoverCleaning</option>
              <option value="CheckoutClean">CheckoutClean</option>
              <option value="DailyClean">DailyClean</option>
              <option value="DeepClean">DeepClean</option>
              <option value="DeepInspection">DeepInspection</option>
            </select>
          </label>
          <label>Assigned Staff *
            <input type="text" placeholder="Staff name" maxlength="50" [(ngModel)]="newTask.assignedTo">
          </label>
          <label>Remarks
            <input type="text" placeholder="Optional notes" maxlength="150" [(ngModel)]="newTask.remarks">
          </label>
          <button type="button" class="btn btn-primary" (click)="addTask()">+ Assign Task</button>
        </div>
        <div class="alert-error" *ngIf="errorMessage">{{ errorMessage }}</div>
        <div class="alert-success" *ngIf="successMessage">{{ successMessage }}</div>
      </div>

      <div class="card">
        <h3>Task Queue</h3>
        <table>
          <tr>
            <th>Task #</th><th>Room #</th><th>Date</th><th>Type</th><th>Assigned To</th><th>Status</th><th>Action</th>
          </tr>
          <tr *ngFor="let t of tasks">
            <td>{{ t.taskId }}</td>
            <td><strong>{{ t.room?.roomNumber }}</strong></td>
            <td>{{ t.taskDate }}</td>
            <td>{{ t.taskType }}</td>
            <td>
              <span *ngIf="t.assignedTo && t.assignedTo.trim() && t.assignedTo !== 'Unassigned'">{{ t.assignedTo }}</span>
              <span *ngIf="!t.assignedTo || !t.assignedTo.trim() || t.assignedTo === 'Unassigned'" class="badge badge-gray">Unassigned</span>
            </td>
            <td>
              <span class="badge" [ngClass]="t.taskStatus === 'Completed' ? 'badge-green' : 'badge-amber'">
                {{ t.taskStatus }}
              </span>
            </td>
            <td>
              <button
                type="button"
                class="btn btn-primary btn-sm"
                *ngIf="!t.assignedTo || !t.assignedTo.trim() || t.assignedTo === 'Unassigned'"
                (click)="assignStaff(t)">
                Assign Staff
              </button>
              <button
                type="button"
                class="btn btn-success btn-sm"
                *ngIf="t.taskStatus !== 'Completed'"
                (click)="markCompleted(t)">
                Mark Completed
              </button>
            </td>
          </tr>
        </table>
      </div>
    </div>

    <!-- TAB 2: ROOM STATUS VIEW -->
    <div class="card" *ngIf="activeTab === 'status'">
      <h3>Live Room Readiness Status</h3>
      <p class="card-subtitle">Rooms automatically switch to Available (Ready) once their housekeeping task is completed.</p>
      <table>
        <tr><th>Room #</th><th>Floor</th><th>Category</th><th>Current Status</th></tr>
        <tr *ngFor="let r of rooms">
          <td><strong>{{ r.roomNumber }}</strong></td>
          <td>Floor {{ r.floor }}</td>
          <td>{{ r.roomType?.typeName }}</td>
          <td>
            <span class="badge" [ngClass]="getStatusBadge(r.roomStatus)">
              {{ r.roomStatus === 'Available' ? 'Available (Ready)' : r.roomStatus }}
            </span>
          </td>
        </tr>
      </table>
    </div>
  `
})
export class HousekeepingTasksComponent implements OnInit {
  activeTab: 'tasks' | 'status' = 'tasks';
  rooms: any[] = [];
  tasks: any[] = [];
  successMessage = '';
  errorMessage = '';

  newTask = {
    roomId: 1,
    taskDate: '2026-12-04',
    taskType: 'TurnoverCleaning',
    assignedTo: 'Lakshmi',
    remarks: 'Standard turnover clean'
  };

  constructor(private api: HotelOpsService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadRooms();
    this.loadTasks();
  }

  getStatusBadge(status: string): string {
    const s = (status || '').toLowerCase();
    if (s === 'available') return 'badge-green';
    if (s === 'occupied') return 'badge-blue';
    if (s === 'cleaning') return 'badge-amber';
    return 'badge-red';
  }

  loadRooms(): void {
    this.api.getRooms().subscribe((data: any[]) => {
      this.rooms = data;
      if (data.length > 0 && !this.newTask.roomId) {
        this.newTask.roomId = data[0].roomId;
      }
      this.cdr.detectChanges();
    });
  }

  loadTasks(): void {
    this.api.getHousekeepingTasks().subscribe((data: any[]) => {
      this.tasks = data;
      this.cdr.detectChanges();
    });
  }

  addTask(): void {
    this.successMessage = '';
    this.errorMessage = '';
    if (!this.newTask.taskDate) {
      this.errorMessage = 'Task Date is required.';
      this.cdr.detectChanges();
      return;
    }
    if (!/^[A-Za-z ]{2,50}$/.test(this.newTask.assignedTo.trim())) {
      this.errorMessage = 'Assigned Staff must be 2–50 letters and spaces only.';
      this.cdr.detectChanges();
      return;
    }
    const payload = {
      room: { roomId: Number(this.newTask.roomId) },
      taskDate: this.newTask.taskDate,
      taskType: this.newTask.taskType,
      assignedTo: this.newTask.assignedTo.trim(),
      taskStatus: 'Pending',
      remarks: this.newTask.remarks.trim()
    };
    this.api.createHousekeepingTask(payload).subscribe({
      next: () => {
        this.successMessage = 'Housekeeping task assigned!';
        this.loadTasks();
        this.loadRooms();
      },
      error: (err: any) => {
        this.errorMessage = err.error?.message || 'Error adding task.';
        this.cdr.detectChanges();
      }
    });
  }

  assignStaff(task: any): void {
    const staffName = prompt('Enter staff name to assign:', 'Lakshmi');
    if (!staffName || !/^[A-Za-z ]{2,50}$/.test(staffName.trim())) return;
    const payload = {
      room: { roomId: task.room.roomId },
      taskDate: task.taskDate,
      taskType: task.taskType,
      assignedTo: staffName.trim(),
      taskStatus: task.taskStatus,
      remarks: task.remarks
    };
    this.api.updateHousekeepingTask(task.taskId, payload).subscribe(() => {
      this.successMessage = `Assigned Task #${task.taskId} to ${staffName.trim()}.`;
      this.loadTasks();
    });
  }

  markCompleted(task: any): void {
    this.successMessage = '';
    this.errorMessage = '';
    const payload = {
      room: { roomId: task.room.roomId },
      reservation: task.reservation ? { reservationId: task.reservation.reservationId } : null,
      taskDate: task.taskDate,
      taskType: task.taskType,
      assignedTo: task.assignedTo || 'Unassigned',
      taskStatus: 'Completed',
      remarks: task.remarks || 'Completed via dashboard'
    };
    this.api.updateHousekeepingTask(task.taskId, payload).subscribe({
      next: () => {
        this.successMessage = `Task completed! Room ${task.room?.roomNumber} is now Available (Ready).`;
        this.loadTasks();
        this.loadRooms();
      },
      error: (err: any) => {
        this.errorMessage = err.error?.message || 'Error completing task.';
        this.cdr.detectChanges();
      }
    });
  }
}