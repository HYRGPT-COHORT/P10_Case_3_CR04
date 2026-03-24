import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONSTANTS } from '../../constants/api.constants';

export interface LoginResponse {
  userId: number;
  role: string;
  message: string;
}

@Injectable({
  providedIn: 'root',
})
export class Auth {
  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${API_CONSTANTS.BASE_URL}${API_CONSTANTS.USERS}/login`,
      { email, password }
    );
  }
}
