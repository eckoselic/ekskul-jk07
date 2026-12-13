import { getToken } from "./auth";
import { GAS_URL, IS_PREVIEW } from "./config";
import { handlePreviewAction } from "./preview-store";
import { ApiResponse } from "./types";

export async function callGasApi<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {},
  options?: { skipAuth?: boolean }
): Promise<ApiResponse<T>> {
  const token = options?.skipAuth ? undefined : getToken() || undefined;

  if (IS_PREVIEW) {
    return handlePreviewAction<T>(action, payload, token);
  }

  if (!GAS_URL || GAS_URL === "URL_DEPLOY_GAS_ANDA_DISINI") {
    return {
      success: false,
      message:
        "NEXT_PUBLIC_GAS_URL belum dikonfigurasi. Isi URL Web App GAS di .env.local atau aktifkan NEXT_PUBLIC_IS_PREVIEW=true.",
      data: null as unknown as T,
    };
  }

  try {
    const res = await fetch(GAS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify({
        action,
        payload,
        ...(token ? { token } : {}),
      }),
      redirect: "follow",
    });

    if (!res.ok) {
      return {
        success: false,
        message: `Gagal terhubung ke server GAS (HTTP ${res.status}).`,
        data: null as unknown as T,
      };
    }

    const json = (await res.json()) as ApiResponse<T>;
    return json;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Terjadi kesalahan jaringan ke server GAS.";
    return {
      success: false,
      message: `Koneksi gagal: ${message}`,
      data: null as unknown as T,
    };
  }
}

export async function fetchPublicPortalData<T = unknown>(): Promise<ApiResponse<T>> {
  if (IS_PREVIEW) {
    return handlePreviewAction<T>("getPublicPortalData", {});
  }
  return callGasApi<T>("getPublicPortalData", {}, { skipAuth: true });
}
