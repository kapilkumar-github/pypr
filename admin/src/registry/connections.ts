/** Admin API connections by application id (docs 8). Plain data so scripts can read it; the registry references it. */
export const CONNECTIONS: Record<string, { urlEnv: string; tokenEnv: string }> = {
  pyprmotion: { urlEnv: "PYPR_MOTION_ADMIN_URL", tokenEnv: "PYPR_MOTION_ADMIN_TOKEN" },
  // pyprapply: { urlEnv: "PYPR_APPLY_ADMIN_URL", tokenEnv: "PYPR_APPLY_ADMIN_TOKEN" },   when Apply serves /api/admin/v1
  // pyprboard: { urlEnv: "PYPR_BOARD_ADMIN_URL", tokenEnv: "PYPR_BOARD_ADMIN_TOKEN" },   when Board serves /api/admin/v1
};
