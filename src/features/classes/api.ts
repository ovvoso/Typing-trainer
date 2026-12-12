import type { SupabaseClient } from "@supabase/supabase-js";
import type { Text } from "../../shared/i18n";
import {
  parseClass,
  parseMember,
  type ClassMember,
  type SchoolClass,
  type StudentStats,
} from "./classes";

/** Le serveur n'a pas (encore) le Plan Classe : script SQL non lancé. */
export class ClassesUnavailableError extends Error {
  constructor() {
    super("Plan Classe non activé sur le serveur");
    this.name = "ClassesUnavailableError";
  }
}

/** Refus du serveur, avec son code (voir …_classes.sql). */
export class ClassError extends Error {
  constructor(
    readonly reason:
      "unknownCode" | "full" | "tooMany" | "ownClass" | "notFound",
  ) {
    super(reason);
    this.name = "ClassError";
  }
}

interface ServerError {
  code?: string;
  message: string;
}

const REASONS: Readonly<Record<string, ClassError["reason"]>> = {
  P0010: "unknownCode",
  P0011: "full",
  P0012: "tooMany",
  P0013: "ownClass",
  P0014: "notFound",
};

/** Codes de PostgREST et PostgreSQL : fonction ou table inconnue. */
const UNAVAILABLE = new Set(["PGRST202", "PGRST205", "42P01", "42883"]);

function fail(error: ServerError): never {
  if (error.code !== undefined && UNAVAILABLE.has(error.code)) {
    throw new ClassesUnavailableError();
  }
  const reason = error.code === undefined ? undefined : REASONS[error.code];
  if (reason) throw new ClassError(reason);
  throw new Error(error.message);
}

interface Result {
  data: unknown;
  error: ServerError | null;
}

function oneClass(result: Result): SchoolClass {
  if (result.error) fail(result.error);
  const found = parseClass(result.data);
  if (!found) throw new Error("Réponse inattendue du serveur");
  return found;
}

const CLASS_COLUMNS = "id, name, owner_name, code, owner_id, created_at";
const MEMBER_COLUMNS =
  "user_id, name, avatar_url, joined_at, xp, streak, best_wpm, recent_wpm, accuracy, lessons_passed, stars, week_minutes, last_played_at";

/** Classes du compte : celles qu'il anime et celles qu'il suit. */
export async function fetchClasses(
  client: SupabaseClient,
  userId: string,
): Promise<{ teaching: SchoolClass[]; joined: SchoolClass[] }> {
  const { data, error } = await client
    .from("classes")
    .select(CLASS_COLUMNS)
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) fail(error);
  const all = (data as unknown[]).flatMap((row) => {
    const parsed = parseClass(row);
    return parsed ? [parsed] : [];
  });
  return {
    teaching: all.filter((c) => c.ownerId === userId),
    joined: all.filter((c) => c.ownerId !== userId),
  };
}

/** Une classe et ses élèves (formateur seulement). */
export async function fetchRoster(
  client: SupabaseClient,
  classId: string,
): Promise<{ schoolClass: SchoolClass; members: ClassMember[] }> {
  const [classResult, membersResult] = await Promise.all([
    client.from("classes").select(CLASS_COLUMNS).eq("id", classId).limit(1),
    client
      .from("class_members")
      .select(MEMBER_COLUMNS)
      .eq("class_id", classId)
      .limit(500),
  ]);
  if (classResult.error) fail(classResult.error);
  if (membersResult.error) fail(membersResult.error);
  const schoolClass = parseClass((classResult.data as unknown[])[0]);
  if (!schoolClass) throw new ClassError("notFound");
  return {
    schoolClass,
    members: (membersResult.data as unknown[]).flatMap((row) => {
      const parsed = parseMember(row);
      return parsed ? [parsed] : [];
    }),
  };
}

export async function createClass(
  client: SupabaseClient,
  name: string,
  ownerName: string,
): Promise<SchoolClass> {
  return oneClass(
    await client.rpc("class_create", { p_name: name, p_owner_name: ownerName }),
  );
}

export async function joinClass(
  client: SupabaseClient,
  code: string,
  profile: { name: string; avatarUrl: string | null },
): Promise<SchoolClass> {
  return oneClass(
    await client.rpc("class_join", {
      p_code: code,
      p_name: profile.name,
      p_avatar_url: profile.avatarUrl,
    }),
  );
}

async function run(
  client: SupabaseClient,
  name: string,
  args: Record<string, unknown>,
): Promise<void> {
  const result: Result = await client.rpc(name, args);
  if (result.error) fail(result.error);
}

export function leaveClass(client: SupabaseClient, classId: string) {
  return run(client, "class_leave", { p_class: classId });
}

export function removeMember(
  client: SupabaseClient,
  classId: string,
  userId: string,
) {
  return run(client, "class_remove_member", {
    p_class: classId,
    p_user: userId,
  });
}

export function deleteClass(client: SupabaseClient, classId: string) {
  return run(client, "class_delete", { p_class: classId });
}

export async function resetCode(
  client: SupabaseClient,
  classId: string,
): Promise<SchoolClass> {
  return oneClass(await client.rpc("class_reset_code", { p_class: classId }));
}

/**
 * Envoie les chiffres de l'élève à toutes ses classes. Renvoie le nombre de
 * classes mises à jour (0 : il n'en suit aucune).
 */
export async function syncStats(
  client: SupabaseClient,
  profile: { name: string; avatarUrl: string | null },
  stats: StudentStats,
): Promise<number> {
  const result: Result = await client.rpc("class_sync", {
    p_name: profile.name,
    p_avatar_url: profile.avatarUrl,
    p_xp: Math.round(stats.xp),
    p_streak: stats.streak,
    p_best_wpm: stats.bestWpm,
    p_recent_wpm: stats.recentWpm,
    p_accuracy: stats.accuracy,
    p_lessons_passed: stats.lessonsPassed,
    p_stars: stats.stars,
    p_week_minutes: stats.weekMinutes,
    p_last_played_at:
      stats.lastPlayedAt === null
        ? null
        : new Date(stats.lastPlayedAt).toISOString(),
  });
  if (result.error) fail(result.error);
  return typeof result.data === "number" ? result.data : 0;
}

/** Message à montrer pour une erreur de ces fonctions. */
export function explainClassError(error: unknown): Text {
  if (error instanceof ClassesUnavailableError) {
    return {
      fr: "Le Plan Classe n'est pas encore activé sur le serveur.",
      en: "Classes are not enabled on the server yet.",
    };
  }
  if (error instanceof ClassError) {
    switch (error.reason) {
      case "unknownCode":
        return {
          fr: "Ce code ne correspond à aucune classe. Vérifie-le avec ton formateur.",
          en: "This code matches no class. Check it with your teacher.",
        };
      case "full":
        return {
          fr: "Cette classe est complète (200 élèves).",
          en: "This class is full (200 students).",
        };
      case "tooMany":
        return {
          fr: "Tu as déjà 20 classes : supprime-en une pour en créer une autre.",
          en: "You already have 20 classes: delete one to create another.",
        };
      case "ownClass":
        return {
          fr: "C'est ta propre classe : tu la suis déjà comme formateur.",
          en: "This is your own class: you already follow it as its teacher.",
        };
      case "notFound":
        return {
          fr: "Classe introuvable : elle a peut-être été supprimée.",
          en: "Class not found: it may have been deleted.",
        };
    }
  }
  return {
    fr: "Impossible de joindre le serveur. Vérifie ta connexion et réessaie.",
    en: "Could not reach the server. Check your connection and try again.",
  };
}
