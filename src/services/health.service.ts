export function getHealthStatus() {
  return {
    ok: true,
    service: "staff-ops-backend",
    timestamp: new Date().toISOString(),
  };
}
