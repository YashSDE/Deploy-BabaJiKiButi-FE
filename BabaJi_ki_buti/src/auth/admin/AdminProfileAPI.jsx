// src/auth/admin/AdminProfileAPI.jsx
import { app } from "../http";

/**
 * Get current admin profile
 * Backend: GET /api/admin/profile
 */
export async function getAdminProfile() {
  const res = await app.get("/admin/profile");
  return res.data?.data ?? res.data;
}

/**
 * Update admin profile details
 * Backend: PUT /api/admin/profile
 */
export async function updateAdminProfile(payload) {
  const res = await app.put("/admin/profile", payload);
  return res.data?.data ?? res.data;
}

/**
 * Change admin password
 * Backend: PUT /api/admin/profile/password
 */
export async function changeAdminPassword(payload) {
  const res = await app.put("/admin/profile/password", payload);
  return res.data?.data ?? res.data ?? null;
}

/**
 * Update notification preferences
 * Backend: PUT /api/admin/profile/preferences
 */
export async function updateAdminPreferences(payload) {
  const res = await app.put("/admin/profile/preferences", payload);
  return res.data?.data ?? res.data;
}

/**
 * Upload avatar
 * Backend: POST /api/admin/profile/avatar
 */
export async function uploadAdminAvatar(file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await app.post("/admin/profile/avatar", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return res.data?.data ?? res.data;
}
