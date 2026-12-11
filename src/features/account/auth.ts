/** Règles et messages de l'authentification par e-mail et mot de passe. */

import type { Text } from "../../shared/i18n";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

/** Écrans du formulaire de compte. */
export type AuthMode = "signup" | "signin" | "forgot";

export const AUTH_TEXTS: Readonly<
  Record<AuthMode, { title: Text; intro: Text }>
> = {
  signup: {
    title: { fr: "Crée ton profil", en: "Create your profile" },
    intro: {
      fr: "Gratuit : tes progrès te suivent sur tous tes appareils.",
      en: "Free: your progress follows you on all your devices.",
    },
  },
  signin: {
    title: { fr: "Content de te revoir !", en: "Welcome back!" },
    intro: {
      fr: "Connecte-toi pour retrouver tes leçons, ta série et tes statistiques.",
      en: "Sign in to get back your lessons, streak and stats.",
    },
  },
  forgot: {
    title: { fr: "Mot de passe oublié", en: "Forgot password" },
    intro: {
      fr: "Entre ton e-mail : tu recevras un lien pour choisir un nouveau mot de passe.",
      en: "Enter your email: you will get a link to choose a new password.",
    },
  },
};

/**
 * Problème du mot de passe choisi, ou `null` s'il convient : au moins
 * PASSWORD_MIN_LENGTH caractères, avec des lettres et des chiffres.
 */
export function passwordProblem(password: string): Text | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      fr: `Le mot de passe doit faire au moins ${String(PASSWORD_MIN_LENGTH)} caractères.`,
      en: `The password must be at least ${String(PASSWORD_MIN_LENGTH)} characters.`,
    };
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return {
      fr: `Le mot de passe doit faire au plus ${String(PASSWORD_MAX_LENGTH)} caractères.`,
      en: `The password must be at most ${String(PASSWORD_MAX_LENGTH)} characters.`,
    };
  }
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) {
    return {
      fr: "Mets au moins une lettre et un chiffre.",
      en: "Use at least one letter and one digit.",
    };
  }
  return null;
}

/** Résultat d'une action de compte, pour le formulaire. */
export type AuthResult =
  | { status: "error"; message: Text; code?: string }
  /** Un e-mail a été envoyé (confirmation ou réinitialisation). */
  | { status: "checkEmail" }
  | { status: "signedIn" };

function errorCode(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    const { code } = error;
    if (typeof code === "string") return code;
  }
  return "";
}

/** Message lisible (français et anglais) pour une erreur de Supabase Auth. */
export function explainAuthError(error: unknown): {
  message: Text;
  code: string;
} {
  const code = errorCode(error);
  const text = error instanceof Error ? error.message : "";
  const is = (codes: readonly string[], pattern: RegExp) =>
    codes.includes(code) || pattern.test(text);
  const result = (fr: string, en: string) => ({ message: { fr, en }, code });

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return result("Pas de connexion internet.", "No internet connection.");
  }
  if (is(["invalid_credentials"], /invalid login credentials/i)) {
    return result(
      "E-mail ou mot de passe incorrect.",
      "Wrong email or password.",
    );
  }
  if (is(["email_not_confirmed"], /email not confirmed/i)) {
    return {
      message: {
        fr: "Confirme d'abord ton adresse : clique sur le lien reçu par e-mail.",
        en: "Confirm your address first: click the link in the email you received.",
      },
      code: "email_not_confirmed",
    };
  }
  if (
    is(["user_already_exists", "email_exists"], /already (registered|exists)/i)
  ) {
    return {
      message: {
        fr: "Cette adresse a déjà un compte. Connecte-toi, ou utilise « Mot de passe oublié ».",
        en: "This address already has an account. Sign in, or use “Forgot password”.",
      },
      code: "user_already_exists",
    };
  }
  if (is(["weak_password"], /password should/i)) {
    return result(
      "Mot de passe trop faible. Choisis-en un plus long.",
      "Password too weak. Choose a longer one.",
    );
  }
  if (is(["same_password"], /different from the old/i)) {
    return result(
      "Choisis un mot de passe différent de l'ancien.",
      "Choose a password different from the old one.",
    );
  }
  if (is(["otp_expired"], /expired|invalid/i)) {
    return result(
      "Ce lien a expiré ou a déjà servi. Demande un nouvel e-mail.",
      "This link has expired or was already used. Ask for a new email.",
    );
  }
  if (
    is(
      ["over_email_send_rate_limit", "over_request_rate_limit"],
      /rate limit|too many/i,
    )
  ) {
    return result(
      "Trop de demandes. Réessaie dans quelques minutes.",
      "Too many requests. Try again in a few minutes.",
    );
  }
  if (is(["email_address_invalid"], /email address .* invalid/i)) {
    return result("Adresse e-mail invalide.", "Invalid email address.");
  }
  if (is(["signup_disabled"], /signups not allowed/i)) {
    return result(
      "Les inscriptions sont fermées pour le moment.",
      "Sign-ups are closed for now.",
    );
  }
  return result(
    "Une erreur est survenue. Réessaie.",
    "Something went wrong. Try again.",
  );
}
