// enable-totp.ts
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// Initialize Admin SDK using Application Default Credentials
// Set GOOGLE_APPLICATION_CREDENTIALS env var to your service account JSON path before running
initializeApp({ credential: applicationDefault() });

async function enableTotp() {
  await getAuth().projectConfigManager().updateProjectConfig({
    multiFactorConfig: {
      state: "ENABLED",
      providerConfigs: [
        {
          state: "ENABLED",
          totpProviderConfig: { adjacentIntervals: 5 },
        },
      ],
    },
  });

  console.log("✅ TOTP abilitato sul progetto Firebase");
}

enableTotp().catch((err) => {
  console.error("❌ Errore durante l'abilitazione TOTP:", err);
  process.exit(1);
});
