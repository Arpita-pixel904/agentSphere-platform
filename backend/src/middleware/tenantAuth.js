import { store } from "../store/memoryStore.js";

const VALID_ROLES = ["owner", "admin", "operator", "viewer"];

export function requireTenantContext(req, res, next) {
  const tenantId = req.header("x-tenant-id");
  const role = (req.header("x-user-role") || "operator").toLowerCase();

  if (!tenantId) {
    return res.status(401).json({
      error: "MISSING_TENANT_HEADER",
      message: "Header 'x-tenant-id' is required for multi-tenant isolation.",
    });
  }

  const tenant = store.tenants.find((t) => t.id === tenantId);
  if (!tenant) {
    return res.status(403).json({
      error: "INVALID_TENANT",
      message: `Tenant '${tenantId}' does not exist or access is denied.`,
    });
  }

  if (!VALID_ROLES.includes(role)) {
    return res.status(403).json({
      error: "INVALID_ROLE",
      message: `Role '${role}' is not permitted.`,
    });
  }

  req.tenant = tenant;
  req.userRole = role;
  next();
}

export function requireWriteRole(req, res, next) {
  if (req.userRole === "viewer") {
    return res.status(403).json({
      error: "INSUFFICIENT_PERMISSIONS",
      message: "Viewer role is read-only and cannot modify resources or approve executions.",
    });
  }
  next();
}