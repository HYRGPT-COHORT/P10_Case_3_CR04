import { Routes } from '@angular/router';
import { Login } from './auth/login/login';
import { Signup } from './auth/signup/signup';
import { authGuard } from './core/guards/auth-guard';
import { OwnerDashboard } from './dashboard/owner-dashboard/owner-dashboard';
import { AssigneeDashboard } from './dashboard/assignee-dashboard/assignee-dashboard';
import { CreateProject } from './project/create-project/create-project';
import { CreateIssue } from './issue/create-issue/create-issue';
import { IssueDetail } from './issue/issue-detail/issue-detail';
import { EditProject } from './project/edit-project/edit-project';
import { EditIssue } from './issue/edit-issue/edit-issue';

export const routes: Routes = [
  { path: '', component: Login },
  { path: 'signup', component: Signup },
  { path: 'owner-dashboard',    component: OwnerDashboard,    canActivate: [authGuard] },
  { path: 'assignee-dashboard', component: AssigneeDashboard, canActivate: [authGuard] },
  { path: 'create-project',     component: CreateProject,     canActivate: [authGuard] },
  { path: 'create-issue',       component: CreateIssue,       canActivate: [authGuard] },
  { path: 'issue-detail/:id',   component: IssueDetail,       canActivate: [authGuard] },
  { path: 'edit-issue/:id',     component: EditIssue,         canActivate: [authGuard] },
  { path: 'edit-project/:id',   component: EditProject,       canActivate: [authGuard] }
];