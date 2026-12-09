import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { userBadges, users } from './schema.ts';

function sanitizeUsername(base: string, uid: string): string {
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '')
    .slice(0, 16);
  const prefix = clean.length >= 3 ? clean : 'member';
  const suffix = uid.slice(-4).toLowerCase().replace(/[^a-z0-9]/g, 'x');
  return `${prefix}_${suffix}`;
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string,
  avatarUrl?: string
) {
  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing[0]) {
      return existing[0];
    }

    const safeName = (displayName || email.split('@')[0] || 'Careerfold Member').slice(0, 60);
    const username = sanitizeUsername(safeName, uid);
    const isInitialAdmin = email.toLowerCase() === 'ojesanmitope84@gmail.com';

    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        name: safeName,
        username,
        avatarUrl: avatarUrl || null,
        role: isInitialAdmin ? 'admin' : 'member',
        onboarded: false,
        points: 25,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
        },
      })
      .returning();

    const createdUser = result[0];
    if (createdUser) {
      await db
        .insert(userBadges)
        .values({
          userId: createdUser.id,
          badgeKey: 'early_circle',
          badgeName: 'Circle Explorer',
          description: 'Joined Careerfold and set up your member identity.',
        })
        .onConflictDoNothing();
    }
    return createdUser;
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export async function awardBadge(
  userId: number,
  badgeKey: string,
  badgeName: string,
  description: string,
  pointsAwarded = 20
) {
  try {
    const inserted = await db
      .insert(userBadges)
      .values({
        userId,
        badgeKey,
        badgeName,
        description,
      })
      .onConflictDoNothing()
      .returning();

    if (inserted.length > 0 && pointsAwarded > 0) {
      await db
        .update(users)
        .set({ points: sql`${users.points} + ${pointsAwarded}` })
        .where(eq(users.id, userId));
    }
  } catch (error) {
    console.error('Failed to award badge:', error);
  }
}
