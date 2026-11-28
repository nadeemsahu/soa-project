import {
  ApiError,
  type Appointment,
  type AuthRequest,
  type AuthResponse,
  type Bill,
  type Doctor,
  type MedicalRecord,
  type Patient,
  type TokenValidationResponse,
} from '../types/api';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
const TOKEN_STORAGE_KEY = 'apexcare_session_token';

export function getStoredToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  includeAuth = true,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (includeAuth) {
    const token = getStoredToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch (err) {
    throw new ApiError('Unable to connect to ApexCare servers. Please try again.', 0, err);
  }

  const contentType = res.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await res.json().catch(() => null) : await res.text().catch(() => '');

  if (!res.ok) {
    const errorMessage =
      (payload && typeof payload === 'object' && 'error' in payload && String((payload as { error: unknown }).error)) ||
      (payload && typeof payload === 'object' && 'message' in payload && String((payload as { message: unknown }).message)) ||
      (typeof payload === 'string' && payload.trim()) ||
      `Request failed (${res.status})`;
    throw new ApiError(errorMessage, res.status, payload);
  }

  return payload as T;
}

export const apiClient = {
  login(body: AuthRequest): Promise<AuthResponse> {
    return requestJson<AuthResponse>(
      '/api/auth/login',
      { method: 'POST', body: JSON.stringify(body) },
      false,
    );
  },

  validateToken(tokenOverride?: string): Promise<TokenValidationResponse> {
    const token = tokenOverride ?? getStoredToken();
    return requestJson<TokenValidationResponse>(
      '/api/auth/validate',
      {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      },
      false,
    );
  },

  getPatients(): Promise<Patient[]> {
    return requestJson<Patient[]>('/api/patients');
  },

  registerPatient(patient: Omit<Patient, 'id'> & { id?: string }): Promise<Patient> {
    return requestJson<Patient>('/api/patients', {
      method: 'POST',
      body: JSON.stringify(patient),
    });
  },

  getPatientRecords(patientId: string): Promise<MedicalRecord[]> {
    return requestJson<MedicalRecord[]>(`/api/patients/${encodeURIComponent(patientId)}/records`);
  },

  addMedicalRecord(
    patientId: string,
    record: Omit<MedicalRecord, 'id' | 'patientId'>,
  ): Promise<MedicalRecord> {
    return requestJson<MedicalRecord>(`/api/patients/${encodeURIComponent(patientId)}/records`, {
      method: 'POST',
      body: JSON.stringify(record),
    });
  },

  getDoctors(): Promise<Doctor[]> {
    return requestJson<Doctor[]>('/api/doctors');
  },

  getAppointments(filters?: { patientId?: string; doctorId?: string }): Promise<Appointment[]> {
    const params = new URLSearchParams();
    if (filters?.patientId) params.set('patientId', filters.patientId);
    if (filters?.doctorId) params.set('doctorId', filters.doctorId);
    const qs = params.toString();
    return requestJson<Appointment[]>(`/api/appointments${qs ? `?${qs}` : ''}`);
  },

  bookAppointment(appointment: Omit<Appointment, 'id' | 'status'>): Promise<Appointment> {
    return requestJson<Appointment>('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(appointment),
    });
  },

  completeAppointment(
    id: string,
    payload: { diagnosis: string; notes: string; fee: number },
  ): Promise<{ message: string; appointment: Appointment }> {
    return requestJson<{ message: string; appointment: Appointment }>(
      `/api/appointments/${encodeURIComponent(id)}/complete`,
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  cancelAppointment(id: string): Promise<{ message: string; id: string }> {
    return requestJson<{ message: string; id: string }>(
      `/api/appointments/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
  },

  getAllBills(patientId?: string): Promise<Bill[]> {
    const qs = patientId ? `?patientId=${encodeURIComponent(patientId)}` : '';
    return requestJson<Bill[]>(`/api/billing${qs}`);
  },

  getPatientBills(patientId: string): Promise<Bill[]> {
    return requestJson<Bill[]>(`/api/billing/patient/${encodeURIComponent(patientId)}`);
  },

  payBill(billId: string): Promise<Bill> {
    return requestJson<Bill>(`/api/billing/${encodeURIComponent(billId)}/pay`, {
      method: 'POST',
    });
  },

  generateBill(payload: {
    appointmentId: string;
    patientId: string;
    doctorId: string;
    doctorName: string;
    date: string;
    fee: number;
    diagnosis: string;
    notes: string;
  }): Promise<Bill> {
    return requestJson<Bill>('/api/billing/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
