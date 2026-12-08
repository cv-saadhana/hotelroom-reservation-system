import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class HotelOpsService {
  private baseUrl = 'http://localhost:8080/api';

  constructor(private http: HttpClient) {}

  getDashboard(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/dashboard`);
  }

  getRoomTypes(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/room-types`);
  }

  createRoomType(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/room-types`, payload);
  }

  getRooms(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/rooms`);
  }

  createRoom(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/rooms`, payload);
  }

  updateRoomStatus(id: number, roomStatus: string): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/rooms/${id}/status`, { roomStatus });
  }

  getAvailableRooms(from: string, to: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/rooms/availability?from=${from}&to=${to}`);
  }

  getGuests(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/guests`);
  }

  createGuest(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/guests`, payload);
  }

  updateGuest(id: number, payload: any): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/guests/${id}`, payload);
  }

  deleteGuest(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/guests/${id}`);
  }

  getReservations(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/reservations`);
  }

  createDirectReservation(payload: any): Observable<any[]> {
    return this.http.post<any[]>(`${this.baseUrl}/reservations/direct`, payload);
  }

  updateReservation(id: number, payload: any): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/reservations/${id}`, payload);
  }

  deleteReservation(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/reservations/${id}`);
  }

  getHousekeepingTasks(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/housekeeping-tasks`);
  }

  createHousekeepingTask(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/housekeeping-tasks`, payload);
  }

  updateHousekeepingTask(id: number, payload: any): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/housekeeping-tasks/${id}`, payload);
  }
}