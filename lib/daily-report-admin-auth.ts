/** Password admin disimpan di session browser (hilang saat tab ditutup). */
export const ADMIN_PASSWORD_STORAGE_KEY = "daily-report-admin-password";
export const ADMIN_USERNAME_STORAGE_KEY = "daily-report-admin-username";
export const ADMIN_USERNAME_HEADER = "x-daily-report-username";
export const ADMIN_PASSWORD_HEADER = "x-daily-report-password";

export function getStoredAdminUsername(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(ADMIN_USERNAME_STORAGE_KEY) || "";
}

export function setStoredAdminUsername(username: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(ADMIN_USERNAME_STORAGE_KEY, username);
}

export function getStoredAdminPassword(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(ADMIN_PASSWORD_STORAGE_KEY) || "";
}

export function setStoredAdminPassword(password: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(ADMIN_PASSWORD_STORAGE_KEY, password);
}

export function clearStoredAdminPassword() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(ADMIN_PASSWORD_STORAGE_KEY);
  sessionStorage.removeItem(ADMIN_USERNAME_STORAGE_KEY);
}
