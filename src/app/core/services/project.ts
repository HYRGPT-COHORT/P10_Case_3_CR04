import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Project } from '../../models/project';
import { API_CONSTANTS } from '../../constants/api.constants';

@Injectable({
  providedIn: 'root'
})
export class ProjectService {
  constructor(private http: HttpClient) {}

  getProjectsByOwner(ownerId: number): Observable<Project[]> {
    return this.http.get<Project[]>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.PROJECTS}/owner/${ownerId}`);
  }

  getProjectById(projectId: number): Observable<Project> {
    return this.http.get<Project>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.PROJECTS}/${projectId}`);
  }

  getAllProjects(): Observable<Project[]> {
    return this.http.get<Project[]>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.PROJECTS}`);
  }

  createProject(project: Partial<Project>): Observable<Project> {
    return this.http.post<Project>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.PROJECTS}`, project);
  }

  updateProject(projectId: number, project: Partial<Project>): Observable<Project> {
    return this.http.put<Project>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.PROJECTS}/${projectId}`, project);
  }

  deleteProject(projectId: number): Observable<void> {
    return this.http.delete<void>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.PROJECTS}/${projectId}`);
  }
}
