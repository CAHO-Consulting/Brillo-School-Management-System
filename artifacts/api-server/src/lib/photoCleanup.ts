import { db, activityPostsTable } from "@workspace/db";
import { sql, isNotNull, lt } from "drizzle-orm";
import { logger } from "./logger";

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

async function cleanExpiredPhotos(): Promise<void> {
  try {
    const now = new Date();
    const result = await db.update(activityPostsTable)
      .set({ photoUrl: null })
      .where(
        sql`${activityPostsTable.photoUrl} IS NOT NULL AND ${activityPostsTable.photoExpiresAt} IS NOT NULL AND ${activityPostsTable.photoExpiresAt} < ${now}`
      )
      .returning({ id: activityPostsTable.id });

    if (result.length > 0) {
      logger.info({ count: result.length }, "Expired photos cleaned up");
    }
  } catch (err) {
    logger.error({ err }, "Photo cleanup job failed");
  }
}

export function startPhotoCleanupJob(): void {
  cleanExpiredPhotos();
  setInterval(cleanExpiredPhotos, CLEANUP_INTERVAL_MS);
  logger.info({ intervalMs: CLEANUP_INTERVAL_MS }, "Photo cleanup job started");
}
