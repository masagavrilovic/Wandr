export interface UserSummary {
  id: number;
  firstName: string;
  lastName: string;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
}