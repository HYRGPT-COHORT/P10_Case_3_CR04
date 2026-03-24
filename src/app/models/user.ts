export interface User {
  userId?: number;
  name?: string;
  email?: string;
  role?: string;
  profileImage?: string;   // Angular camelCase
  profileimage?: string;   // backend returns lowercase
}
