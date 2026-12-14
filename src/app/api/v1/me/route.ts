import { db } from "@/lib/platform-db";
import { getScope, json } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * One bootstrap call for the panel: identity, role, responsibilities,
 * permissions and the branches this user may work in. No hardcoded IDs.
 */
export async function GET(request: Request) {
  const scope = getScope(request);
  if (scope.response) return scope.response;
  const { user, orgId, salonId, branchId } = scope;

  const organization = db.prepare("SELECT id,name,settings_json AS settings FROM organizations WHERE id=?").get(orgId);
  const salon = db.prepare("SELECT id,name,settings_json AS settings FROM salons WHERE id=? AND organization_id=?").get(salonId, orgId);

  const isWide = ["SUPER_ADMIN", "ORG_OWNER"].includes(user.role);
  const branches = isWide
    ? db.prepare(`SELECT b.id,b.name,b.salon_id AS salonId,b.chair_count AS chairCount,b.is_open AS isOpen FROM branches b JOIN salons s ON s.id=b.salon_id WHERE s.organization_id=? ORDER BY b.name`).all(orgId)
    : db.prepare(`SELECT DISTINCT b.id,b.name,b.salon_id AS salonId,b.chair_count AS chairCount,b.is_open AS isOpen FROM branches b JOIN salons s ON s.id=b.salon_id JOIN memberships m ON m.user_id=? AND m.organization_id=s.organization_id AND m.active=1 AND (m.branch_id=b.id OR m.branch_id IS NULL) WHERE s.organization_id=? AND (m.salon_id IS NULL OR m.salon_id=s.id) ORDER BY b.name`).all(user.id, orgId);

  const barbers = db.prepare(`SELECT b.id,b.specialty,b.rating,b.photo_url AS photoUrl,b.bio,b.display_title AS displayTitle,b.experience_years AS experienceYears,b.is_public AS isPublic FROM barbers b WHERE b.user_id=? AND b.salon_id=?`).all(user.id, salonId).map((row: any) => ({ ...row, isPublic: !!row.isPublic }));

  const memberships = db.prepare("SELECT organization_id AS organizationId,salon_id AS salonId,branch_id AS branchId,role,capabilities_json AS capabilities FROM memberships WHERE user_id=? AND active=1").all(user.id);

  return json({
    user: { id: user.id, name: user.name, phone: user.phone, role: user.role, capabilities: user.capabilities, permissions: user.permissions },
    organization: organization ? { id: organization.id, name: organization.name } : null,
    salon: salon ? { id: salon.id, name: salon.name } : null,
    branchId: branchId || branches[0]?.id || null,
    branches,
    barbers,
    memberships
  });
}
