import { auth } from "@/lib/firebaseClient";
import { signInWithEmailAndPassword, getMultiFactorResolver, TotpMultiFactorGenerator } from "firebase/auth";

export async function loginWithMfa(email: string, password: string) {
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  } catch (e: any) {
    if (e?.code === "auth/multi-factor-auth-required") {
      const resolver = getMultiFactorResolver(auth, e);
      const hint = resolver.hints.find((h) => (h as any).factorId === TotpMultiFactorGenerator.FACTOR_ID);
      if (!hint) throw new Error("Nessun fattore TOTP disponibile per questo account");
      const code = prompt("Inserisci codice a 6 cifre dall'Authenticator");
      if (!code) throw new Error("Codice TOTP non inserito");
      const assertion = TotpMultiFactorGenerator.assertionForSignIn((hint as any).uid, code);
      const userCred = await resolver.resolveSignIn(assertion);
      return userCred.user;
    }
    throw e;
  }
}
