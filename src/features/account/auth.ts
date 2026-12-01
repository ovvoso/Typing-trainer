/** Règles et messages de l'authentification par e-mail et mot de passe. */

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

/** Écrans du formulaire de compte. */
export type AuthMode = "signup" | "signin" | "forgot";

export const AUTH_TEXTS: Readonly<
  Record<AuthMode, { title: string; intro: string }>
> = {
  signup: {
    title: "Crée ton profil",
    intro: "Gratuit : tes progrès te suivent sur tous tes appareils.",
  },
  signin: {
    title: "Content de te revoir !",
    intro:
      "Connecte-toi pour retrouver tes leçons, ta série et tes statistiques.",
  },
  forgot: {
    title: "Mot de passe oublié",
    intro:
      "Entre ton e-mail : tu recevras un lien pour choisir un nouveau mot de passe.",
  },
};

/**
 * Problème du mot de passe choisi, ou `null` s'il convient : au moins
 * PASSWORD_MIN_LENGTH caractères, avec des lettres et des chiffres.
 */
export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Le mot de passe doit faire au moins ${String(PASSWORD_MIN_LENGTH)} caractères.`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Le mot de passe doit faire au plus ${String(PASSWORD_MAX_LENGTH)} caractères.`;
  }
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) {
    return "Mets au moins une lettre et un chiffre.";
  }
  return null;
}

/** Résultat d'une action de compte, pour le formulaire. */
export type AuthResult =
  | { status: "error"; message: string; code?: string }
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

/** Message lisible (en français) pour une erreur de Supabase Auth. */
export function explainAuthError(error: unknown): {
  message: string;
  code: string;
} {
  const code = errorCode(error);
  const text = error instanceof Error ? error.message : "";
  const is = (codes: readonly string[], pattern: RegExp) =>
    codes.includes(code) || pattern.test(text);
  const result = (message: string) => ({ message, code });

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return result("Pas de connexion internet.");
  }
  if (is(["invalid_credentials"], /invalid login credentials/i)) {
    return result("E-mail ou mot de passe incorrect.");
  }
  if (is(["email_not_confirmed"], /email not confirmed/i)) {
    return {
      message:
        "Confirme d'abord ton adresse : clique sur le lien reçu par e-mail.",
      code: "email_not_confirmed",
    };
  }
  if (
    is(["user_already_exists", "email_exists"], /already (registered|exists)/i)
  ) {
    return {
      message:
        "Cette adresse a déjà un compte. Connecte-toi, ou utilise « Mot de passe oublié ».",
      code: "user_already_exists",
    };
  }
  if (is(["weak_password"], /password should/i)) {
    return result("Mot de passe trop faible. Choisis-en un plus long.");
  }
  if (is(["same_password"], /different from the old/i)) {
    return result("Choisis un mot de passe différent de l'ancien.");
  }
  if (is(["otp_expired"], /expired|invalid/i)) {
    return result(
      "Ce lien a expiré ou a déjà servi. Demande un nouvel e-mail.",
    );
  }
  if (
    is(
      ["over_email_send_rate_limit", "over_request_rate_limit"],
      /rate limit|too many/i,
    )
  ) {
    return result("Trop de demandes. Réessaie dans quelques minutes.");
  }
  if (is(["email_address_invalid"], /email address .* invalid/i)) {
    return result("Adresse e-mail invalide.");
  }
  if (is(["signup_disabled"], /signups not allowed/i)) {
    return result("Les inscriptions sont fermées pour le moment.");
  }
  return result("Une erreur est survenue. Réessaie.");
}
