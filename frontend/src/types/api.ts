export type UserRole =
  | 'ROLE_PATIENT'
  | 'ROLE_DOCTOR'
  | 'ROLE_BILLING_STAFF'
  | 'ROLE_ADMIN';

export interface AuthRequest {
  identity: string;
  password?: string;
  role?: string;
}

export interface AuthResponse {
  token: string;
  type: string;
  userId: string;
  username: string;
  name: string;
  role: UserRole | string;
  email: string;
}

export interface TokenValidationResponse {
  valid: boolean;
  username: string;
  userId: string;
  role: string;
  name: string;
  expiresAt: string | number;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  bloodGroup: string;
  allergies: string;
  email: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  experience: string;
  fee: number;
  nextAvailable: string;
  email: string;
  image: string;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  date: string;
  doctorName: string;
  diagnosis: string;
  notes: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  date: string;
  time: string;
  status: 'Upcoming' | 'Completed' | 'Cancelled' | string;
  reason: string;
  fee: number;
  diagnosis?: string;
  notes?: string;
}

export interface Bill {
  id: string;
  appointmentId: string;
  patientId: string;
  date: string;
  amount: number;
  tax: number;
  totalAmount: number;
  status: 'Pending' | 'Paid' | string;
  description: string;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}
