import { environment } from '../environments/environment';

export const API_CONSTANTS = {
  BASE_URL: environment.apiUrl,
  ISSUES:   '/issues',
  PROJECTS: '/projects',
  USERS:    '/users',
  SIGNUP:   '/users/signup'
};
