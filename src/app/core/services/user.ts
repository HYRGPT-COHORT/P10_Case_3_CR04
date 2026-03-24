import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User } from '../../models/user';
import { API_CONSTANTS } from '../../constants/api.constants';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  constructor(private http: HttpClient) {}

  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.USERS}`);
  }

  getUserById(userId: number): Observable<User> {
    return this.http.get<User>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.USERS}/${userId}`);
  }

  createUser(user: any): Observable<any> {
    return this.http.post<any>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.SIGNUP}`, user);
  }
}
