export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(message: string, status: number, code: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> | undefined),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

  const json = await res.json().catch(() => ({
    success: false,
    error: { code: 'PARSE_ERROR', message: 'Respons server tidak dapat dibaca.' },
  }));

  if (!res.ok || !json.success) {
    throw new ApiError(
      json.error?.message || 'Terjadi kesalahan saat menghubungi server.',
      res.status,
      json.error?.code || 'UNKNOWN_ERROR',
      json.error
    );
  }

  return json.data as T;
}
