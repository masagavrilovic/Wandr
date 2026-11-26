export interface UserSummary {
  id: number;
  firstName: string;
  lastName: string;
  imagePath?: string | null;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  removeImage?: boolean;
}