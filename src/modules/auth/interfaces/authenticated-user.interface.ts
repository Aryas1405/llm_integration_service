export interface AuthenticatedUser {
  id: string;
  tenantId: string;
  department: string;
  roles: string[];
}