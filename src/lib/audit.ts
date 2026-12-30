import { FieldValue, type Firestore } from "firebase-admin/firestore";
import type { SynapStarLevel } from "@/lib/types";

export function deriveLevel(synapStars: number): SynapStarLevel {
  const s = Number.isFinite(synapStars) ? synapStars : 0;
  if (s >= 150) return "Luminary";
  if (s >= 75) return "Innovator";
  if (s >= 25) return "Builder";
  return "Explorer";
}

export async function writeAuditLog(
  db: Firestore,
  entry: {
    action: string;
    actorUid: string;
    actorEmail: string;
    actorRole: string;
    targetType: string;
    targetId?: string | null;
    summary: string;
    meta?: Record<string, unknown>;
  }
) {
  try {
    await db.collection("audit_logs").add({
      action: entry.action,
      actorUid: entry.actorUid,
      actorEmail: entry.actorEmail,
      actorRole: entry.actorRole,
      targetType: entry.targetType,
      targetId: entry.targetId || null,
      summary: entry.summary,
      meta: entry.meta || null,
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.warn("[audit_logs] Failed writing audit log:", err);
  }
}
