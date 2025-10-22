// scripts/create-dev-admin.ts
// Usage: tsx scripts/create-dev-admin.ts email@example.com MyStrongP@ssw0rd
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

initializeApp({ credential: applicationDefault() });

async function ensureDevAdmin(email: string, password: string) {
  const auth = getAuth();
  let uid: string;
  try {
    const existing = await auth.getUserByEmail(email);
    uid = existing.uid;
    console.log(`ℹ️  User already exists: ${email} (${uid})`);
  } catch (e: any) {
    if (e?.errorInfo?.code === 'auth/user-not-found') {
      const created = await auth.createUser({ email, password, emailVerified: true, displayName: 'Dev Admin' });
      uid = created.uid;
      console.log(`✅ Created user: ${email} (${uid})`);
    } else {
      throw e;
    }
  }

  // Force emailVerified = true for dev
  await auth.updateUser(uid, { emailVerified: true });
  // Apply admin claims
  await auth.setCustomUserClaims(uid, { isAdmin: true });
  console.log(`✅ Set isAdmin claim and verified email for ${email}`);
}

const email = process.argv[2];
const password = process.argv[3];
if (!email || !password) {
  console.error("Usage: tsx scripts/create-dev-admin.ts email@example.com MyStrongP@ssw0rd");
  process.exit(1);
}

ensureDevAdmin(email, password).catch((err) => {
  console.error("❌ Error creating dev admin:", err);
  process.exit(1);
});
