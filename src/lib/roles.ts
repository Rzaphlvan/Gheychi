/**
 * Compatibility entry point. The definitions moved to `permissions.ts`
 * so the server and the sidebar share one list. Import from there in new code.
 */
export {
  ALLOWED_PATHS,
  ALL_ROLES,
  ACTIONS,
  CAPABILITIES,
  HOME_PATH,
  MANAGER_ROLES,
  MODULES,
  MODULE_LABEL,
  ACTION_LABEL,
  PAGE_PERMISSION,
  PERMISSION_LABEL,
  ROLE_HINT,
  ROLE_LABEL,
  ROLE_PERMISSIONS,
  STAFF_ROLES,
  can,
  canOpenPath,
  canServeClients,
  isManagerRole,
  normalizeCapabilities,
  normalizeRole,
  permissionsFor
} from "@/lib/permissions";
export type { Action, Capability, Module, Permission, StaffRole } from "@/lib/permissions";
