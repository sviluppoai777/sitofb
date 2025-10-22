// scripts/set-admin-claim.ts
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

initializeApp({ credential: applicationDefault() });

async function setAdmin(email: string, isAdmin = true) {
  const user = await getAuth().getUserByEmail(email);
  await getAuth().setCustomUserClaims(user.uid, { isAdmin });
  console.log(`✅ ${email} -> isAdmin: ${isAdmin}`);
}

const email = process.argv[2];
if (!email) {
  console.error("Usage: tsx scripts/set-admin-claim.ts user@email");
  process.exit(1);
}

setAdmin(email).catch((err) => {
  console.error("❌ Errore set admin claim:", err);
  process.exit(1);
});
