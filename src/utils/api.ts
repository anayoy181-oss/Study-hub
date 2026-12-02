const TOKEN_KEY = 'focus_tree_token';
const ADMIN_RESTORE_KEY = 'studyhub_admin_restore_token';
const LEGACY_ADMIN_RESTORE_KEY = 'yalla_admin_restore_token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getAdminRestoreToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_RESTORE_KEY) || localStorage.getItem(LEGACY_ADMIN_RESTORE_KEY);
  } catch {
    return null;
  }
}

export function setAdminRestoreToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(ADMIN_RESTORE_KEY, token);
    } else {
      localStorage.removeItem(ADMIN_RESTORE_KEY);
      localStorage.removeItem(LEGACY_ADMIN_RESTORE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('تعذر الاتصال بالخادم — تحقق من اتصال الإنترنت أو تشغيل سيرفر المنصة');
  }

  const contentType = res.headers.get('content-type') || '';
  let data: any = {};
  if (contentType.includes('application/json')) {
    data = await res.json().catch(() => ({}));
  } else {
    const rawText = await res.text().catch(() => '');
    if (!res.ok) {
      if (res.status === 404) {
        throw new Error('نقطة خدمة البيانات غير متاحة على هذا الاستضافة (404) — تأكد من نشر المنصة بسيرفر Node.js الكامل');
      }
      if (res.status >= 500) {
        throw new Error(`حدث خطأ مؤقت في السيرفر (${res.status}) — حاول مرة أخرى`);
      }
      throw new Error(rawText && rawText.length < 180 ? rawText : `تعذر تنفيذ الطلب (${res.status})`);
    }
  }

  if (!res.ok) {
    throw new Error(data?.error || `تعذر تنفيذ الطلب (${res.status})`);
  }
  return data as T;
}
