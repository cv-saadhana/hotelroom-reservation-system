import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HotelOpsService } from '../services/hotel-ops.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="hero">
      <div>
        <h1>Welcome to Grand Horizon Hotel Operations</h1>
        <p>Manage room inventory, guest registrations, date-range reservations, and housekeeping workflows from one streamlined portal.</p>
      </div>
      <div class="hero-actions">
        <a routerLink="/reservations" class="hero-btn primary">+ New Reservation</a>
        <a routerLink="/dashboard" class="hero-btn secondary">View Live Dashboard</a>
      </div>
    </div>

    <div class="stats-row" *ngIf="summary">
      <div class="stat-box blue">
        <span>Total Rooms</span>
        <strong>{{ summary.totalRooms }}</strong>
      </div>
      <div class="stat-box green">
        <span>Ready / Available</span>
        <strong>{{ summary.readyRooms }}</strong>
      </div>
      <div class="stat-box indigo">
        <span>Occupied Rooms</span>
        <strong>{{ summary.occupiedRooms }}</strong>
      </div>
      <div class="stat-box amber">
        <span>Needs Cleaning</span>
        <strong>{{ summary.cleaningRooms }}</strong>
      </div>
    </div>

    <h3 class="section-title">Choose an Operation</h3>
    <div class="modules-grid">
      <a routerLink="/reservations" class="module-card border-blue">
        <div class="module-tag blue-tag">Front Desk</div>
        <h4>Reservations & Availability</h4>
        <p>Check room availability by date, create direct bookings, check guests in, and process check-outs.</p>
      </a>

      <a routerLink="/guests" class="module-card border-green">
        <div class="module-tag green-tag">Directory</div>
        <h4>Guest Registration & Search</h4>
        <p>Register new guests with ID proof details, search existing guests by mobile or name, and update profiles.</p>
      </a>

      <a routerLink="/rooms" class="module-card border-indigo">
        <div class="module-tag indigo-tag">Inventory</div>
        <h4>Room Types & Floor Setup</h4>
        <p>Configure room categories and nightly rates, add rooms by floor number, and toggle room readiness.</p>
      </a>

      <a routerLink="/housekeeping" class="module-card border-amber">
        <div class="module-tag amber-tag">Operations</div>
        <h4>Housekeeping & Room Status</h4>
        <p>Assign turnover or deep-cleaning tasks and mark tasks completed to automatically set rooms to Ready.</p>
      </a>

      <a routerLink="/dashboard" class="module-card border-teal">
        <div class="module-tag teal-tag">Overview</div>
        <h4>Operations Dashboard</h4>
        <p>Monitor hotel-wide occupancy rates, active reservations, and rooms waiting for housekeeping clearance.</p>
      </a>
    </div>
  `,
  styles: [`
    .hero {
      background: linear-gradient(135deg, #1e3a8a, #3b82f6);
      color: #ffffff;
      padding: 28px 32px;
      border-radius: 14px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      margin-bottom: 24px;
      box-shadow: 0 6px 18px rgba(30, 58, 138, 0.2);
    }
    .hero h1 { margin: 0 0 8px 0; font-size: 26px; }
    .hero p { margin: 0; max-width: 600px; color: #dbeafe; font-size: 15px; }
    .hero-actions { display: flex; gap: 12px; flex-wrap: wrap; }
    .hero-btn {
      text-decoration: none;
      padding: 11px 18px;
      border-radius: 8px;
      font-weight: 700;
      font-size: 14px;
    }
    .hero-btn.primary { background: #ffffff; color: #1e3a8a; }
    .hero-btn.secondary { background: rgba(255, 255, 255, 0.18); color: #ffffff; border: 1px solid rgba(255,255,255,0.4); }

    .stats-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 14px;
      margin-bottom: 26px;
    }
    .stat-box {
      background: #ffffff;
      padding: 16px 20px;
      border-radius: 12px;
      border-left: 5px solid #2563eb;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.05);
      display: flex;
      flex-direction: column;
    }
    .stat-box span { font-size: 13px; color: #64748b; font-weight: 600; }
    .stat-box strong { font-size: 26px; margin-top: 4px; color: #0f172a; }
    .stat-box.green { border-left-color: #10b981; }
    .stat-box.indigo { border-left-color: #6366f1; }
    .stat-box.amber { border-left-color: #f59e0b; }

    .section-title { margin: 0 0 14px 0; font-size: 18px; color: #1e293b; }
    .modules-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 16px;
    }
    .module-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-top: 4px solid #2563eb;
      border-radius: 12px;
      padding: 20px;
      text-decoration: none;
      color: inherit;
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    .module-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
    }
    .module-card h4 { margin: 10px 0 6px 0; font-size: 17px; color: #0f172a; }
    .module-card p { margin: 0; font-size: 13px; color: #475569; }
    .border-green { border-top-color: #10b981; }
    .border-indigo { border-top-color: #6366f1; }
    .border-amber { border-top-color: #f59e0b; }
    .border-teal { border-top-color: #0d9488; }

    .module-tag {
      display: inline-block;
      padding: 3px 9px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
    }
    .blue-tag { background: #dbeafe; color: #1e40af; }
    .green-tag { background: #dcfce7; color: #166534; }
    .indigo-tag { background: #e0e7ff; color: #3730a3; }
    .amber-tag { background: #fef3c7; color: #92400e; }
    .teal-tag { background: #ccfbf1; color: #115e59; }
  `]
})
export class HomeComponent implements OnInit {
  summary: any = null;

  constructor(private api: HotelOpsService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.api.getDashboard().subscribe((data: any) => {
      this.summary = data;
      this.cdr.detectChanges();
    });
  }
}