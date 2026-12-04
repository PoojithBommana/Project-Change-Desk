import type { Role } from '../constants';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  organisationId: string;
}
