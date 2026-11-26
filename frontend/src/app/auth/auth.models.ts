export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  imagePath?: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}