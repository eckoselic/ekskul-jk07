/**
 * =========================================================================
 * GAS CLIENT HELPER (Backend-For-Frontend)
 * =========================================================================
 * Berjalan secara eksklusif di Next.js Server (Server Actions / Route Handlers).
 * Menangani 302 redirect Google Apps Script secara otomatis dan menyembunyikan API key.
 */

interface GasFetchOptions {
  sheet: string;
  action?: "list" | "get";
  id?: string;
  cache?: RequestCache;
  next?: NextFetchRequestConfig;
}

interface GasMutateOptions<T = Record<string, unknown>> {
  sheet: string;
  action: "create" | "update" | "delete";
  id?: string;
  data?: T;
}

interface GasResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

const GAS_URL = process.env.GAS_WEB_APP_URL;
const GAS_KEY = process.env.GAS_API_KEY;

function getGasConfig() {
  if (!GAS_URL) {
    throw new Error("Variabel lingkungan GAS_WEB_APP_URL belum diatur di .env.local atau Vercel!");
  }
  if (!GAS_KEY) {
    throw new Error("Variabel lingkungan GAS_API_KEY belum diatur di .env.local atau Vercel!");
  }
  return { url: GAS_URL, key: GAS_KEY };
}

/**
 * Fetch data dari GAS (GET request)
 */
export async function gasFetch<T = unknown>(options: GasFetchOptions): Promise<GasResponse<T>> {
  const { url, key } = getGasConfig();

  const queryParams = new URLSearchParams({
    sheet: options.sheet,
    action: options.action || "list",
    apiKey: key,
  });

  if (options.id) {
    queryParams.set("id", options.id);
  }

  const endpoint = `${url}?${queryParams.toString()}`;

  try {
    const res = await fetch(endpoint, {
      method: "GET",
      headers: {
        "Accept": "application/json",
      },
      cache: options.cache || "no-store",
      next: options.next,
    });

    if (!res.ok) {
      return {
        success: false,
        error: `HTTP error: ${res.status} ${res.statusText}`,
      };
    }

    const json = (await res.json()) as GasResponse<T>;
    return json;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat memanggil GAS API";
    return { success: false, error: msg };
  }
}

/**
 * Mutasi data ke GAS (POST request: create, update, delete)
 */
export async function gasMutate<T = unknown>(options: GasMutateOptions): Promise<GasResponse<T>> {
  const { url, key } = getGasConfig();

  const payload = {
    apiKey: key,
    sheet: options.sheet,
    action: options.action,
    id: options.id,
    data: options.data,
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8", // Format yang didukung baik oleh GAS Web App
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      return {
        success: false,
        error: `HTTP error: ${res.status} ${res.statusText}`,
      };
    }

    const json = (await res.json()) as GasResponse<T>;
    return json;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat mutasi data ke GAS";
    return { success: false, error: msg };
  }
}
