import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Issue } from '../../models/issue';
import { API_CONSTANTS } from '../../constants/api.constants';

@Injectable({
  providedIn: 'root'
})
export class IssueService {

  constructor(private http: HttpClient) {}

  getAllIssues(): Observable<Issue[]> {
    return this.http.get<Issue[]>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.ISSUES}`);
  }

  getIssueById(issueId: number): Observable<Issue> {
    return this.http.get<Issue>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.ISSUES}/${issueId}`);
  }

  getIssuesByProject(projectId: number): Observable<Issue[]> {
    return this.http.get<Issue[]>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.ISSUES}/project/${projectId}`);
  }

  getIssuesByOwner(ownerId: number): Observable<Issue[]> {
    return this.http.get<Issue[]>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.ISSUES}/owner/${ownerId}`);
  }

  createIssue(issue: Partial<Issue>): Observable<Issue> {
    return this.http.post<Issue>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.ISSUES}`, issue);
  }

  updateIssue(issueId: number, issue: Partial<Issue>): Observable<Issue> {
    return this.http.put<Issue>(`${API_CONSTANTS.BASE_URL}${API_CONSTANTS.ISSUES}/${issueId}`, issue);
  }
}