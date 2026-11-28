import {
  ApiError,
  type Appointment,
  type AuthRequest,
  type AuthResponse,
  type Bill,
  type Doctor,
  type MedicalRecord,
  type OrchestrationResult,
  type Patient,
  type ServiceHealth,
  type SoapPatientStatus,
  type TokenValidationResponse,
} from '../types/api';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
const TOKEN_STORAGE_KEY = 'apexcare_jwt_token';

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
    throw new ApiError(
      'Unable to reach API Gateway (http://localhost:8080). Verify backend services are running.',
      0,
      err,
    );
  }

  const contentType = res.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await res.json().catch(() => null) : await res.text().catch(() => '');

  if (!res.ok) {
    const errorMessage =
      (payload && typeof payload === 'object' && 'error' in payload && String((payload as { error: unknown }).error)) ||
      (payload && typeof payload === 'object' && 'message' in payload && String((payload as { message: unknown }).message)) ||
      (typeof payload === 'string' && payload.trim()) ||
      `HTTP ${res.status} ${res.statusText}`;
    throw new ApiError(errorMessage, res.status, payload);
  }

  return payload as T;
}

export const apiClient = {
  // --- Auth Service (/api/auth) ---
  login(body: AuthRequest): Promise<AuthResponse> {
    return requestJson<AuthResponse>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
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

  // --- Patient & Doctor Service (/api/patients, /api/doctors) ---
  getPatients(): Promise<Patient[]> {
    return requestJson<Patient[]>('/api/patients');
  },

  getPatientById(id: string): Promise<Patient> {
    return requestJson<Patient>(`/api/patients/${encodeURIComponent(id)}`);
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

  // --- Appointment Service (/api/appointments) ---
  getAppointments(filters?: { patientId?: string; doctorId?: string }): Promise<Appointment[]> {
    const params = new URLSearchParams();
    if (filters?.patientId) params.set('patientId', filters.patientId);
    if (filters?.doctorId) params.set('doctorId', filters.doctorId);
    const qs = params.toString();
    return requestJson<Appointment[]>(`/api/appointments${qs ? `?${qs}` : ''}`);
  },

  bookAppointment(
    appointment: Omit<Appointment, 'id' | 'status'>,
  ): Promise<Appointment> {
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
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  orchestratedCheckout(payload: {
    appointmentId: string;
    diagnosis: string;
    notes: string;
    fee: number;
  }): Promise<OrchestrationResult> {
    return requestJson<OrchestrationResult>('/api/appointments/orchestrated-checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  cancelAppointment(id: string): Promise<{ message: string; id: string }> {
    return requestJson<{ message: string; id: string }>(
      `/api/appointments/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      },
    );
  },

  // --- Billing Service (/api/billing) ---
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

  // --- SOAP XML Web Service (/ws, /ws/patients.wsdl) ---
  async fetchWsdl(): Promise<string> {
    const res = await fetch(`${BASE_URL}/ws/patients.wsdl`);
    if (!res.ok) {
      throw new ApiError(`Failed to fetch WSDL (HTTP ${res.status})`, res.status);
    }
    return res.text();
  },

  async querySoapPatientStatus(patientId: string): Promise<SoapPatientStatus> {
    const rawRequest = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:soap="http://apexcare.com/patient/soap">
  <soapenv:Header/>
  <soapenv:Body>
    <soap:getPatientStatusRequest>
      <soap:patientId>${patientId}</soap:patientId>
    </soap:getPatientStatusRequest>
  </soapenv:Body>
</soapenv:Envelope>`;

    const res = await fetch(`${BASE_URL}/ws`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml;charset=UTF-8',
      },
      body: rawRequest,
    });

    const rawResponse = await res.text();
    if (!res.ok) {
      throw new ApiError(`SOAP request failed (HTTP ${res.status})`, res.status, rawResponse);
    }

    const extractTag = (xml: string, tag: string): string => {
      const match = xml.match(new RegExp(`<(?:[\\w-]+:)?${tag}[^>]*>([^<]*)</(?:[\\w-]+:)?${tag}>`));
      return match ? match[1].trim() : '';
    };

    return {
      patientId: extractTag(rawResponse, 'patientId') || patientId,
      name: extractTag(rawResponse, 'name') || 'Unknown',
      status: extractTag(rawResponse, 'status') || 'UNKNOWN',
      insuranceVerified: extractTag(rawResponse, 'insuranceVerified') === 'true',
      eligibilityCode: extractTag(rawResponse, 'eligibilityCode') || 'N/A',
      rawRequest,
      rawResponse,
    };
  },

  // --- Parallel Microservice Health Probes ---
  async checkAllServicesHealth(): Promise<ServiceHealth[]> {
    const targets = [
      { key: 'auth', label: 'Auth Service (:8081)', endpoint: '/api/auth/health', auth: false },
      { key: 'patient', label: 'Patient Service (:8082)', endpoint: '/api/patients/health', auth: true },
      { key: 'appointment', label: 'Appointment Service (:8083)', endpoint: '/api/appointments/health', auth: true },
      { key: 'billing', label: 'Billing Service (:8084)', endpoint: '/api/billing/health', auth: true },
    ];

    const checks = targets.map(async (target): Promise<ServiceHealth> => {
      const start = performance.now();
      try {
        const data = await requestJson<{ status: string; service?: string }>(
          target.endpoint,
          { method: 'GET' },
          target.auth,
        );
        return {
          key: target.key,
          label: target.label,
          endpoint: target.endpoint,
          status: data.status === 'UP' ? 'UP' : 'DOWN',
          service: data.service,
          latencyMs: Math.round(performance.now() - start),
        };
      } catch (err) {
        return {
          key: target.key,
          label: target.label,
          endpoint: target.endpoint,
          status: 'DOWN',
          latencyMs: Math.round(performance.now() - start),
          error: err instanceof Error ? err.message : 'Service unreachable',
        };
      }
    });

    return Promise.all(checks);
  },
};
