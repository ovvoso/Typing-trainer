import type { SupabaseClient } from "@supabase/supabase-js";
import type { Text } from "../../shared/i18n";
import {
  parseAssignment,
  parseClass,
  parseDay,
  parseDone,
  type Assignment,
  type AssignmentDone,
  parseMember,
  type ClassMember,
  type DayProgress,
  type SchoolClass,
  type StudentDay,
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
      | "unknownCode"
      | "full"
      | "tooMany"
      | "ownClass"
      | "notFound"
      | "tooManyAssignments"
      | "planRequired"
      | "closed",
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
  P0015: "tooManyAssignments",
  P0016: "planRequired",
  P0017: "closed",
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
  "user_id, name, avatar_url, joined_at, xp, streak, best_wpm, recent_wpm, accuracy, lessons_passed, stars, week_minutes, last_played_at, weak_keys";
const DAY_COLUMNS = "day, recent_wpm, accuracy, minutes, lessons_passed, xp";

/** PostgreSQL : colonne inconnue (script de la fiche élève pas lancé). */
const UNDEFINED_COLUMN = "42703";

/** Élèves d'une classe (ou un seul), compatibles avec un serveur plus ancien. */
async function selectMembers(
  client: SupabaseClient,
  classId: string,
  userId?: string,
): Promise<ClassMember[]> {
  const query = (columns: string) => {
    const base = client
      .from("class_members")
      .select(columns)
      .eq("class_id", classId);
    return (userId === undefined ? base : base.eq("user_id", userId)).limit(
      500,
    );
  };
  let result: Result = await query(MEMBER_COLUMNS);
  if (result.error?.code === UNDEFINED_COLUMN) {
    result = await query(MEMBER_COLUMNS.replace(", weak_keys", ""));
  }
  if (result.error) fail(result.error);
  return (result.data as unknown[]).flatMap((row) => {
    const parsed = parseMember(row);
    return parsed ? [parsed] : [];
  });
}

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
  const [classResult, members] = await Promise.all([
    client.from("classes").select(CLASS_COLUMNS).eq("id", classId).limit(1),
    selectMembers(client, classId),
  ]);
  if (classResult.error) fail(classResult.error);
  const schoolClass = parseClass((classResult.data as unknown[])[0]);
  if (!schoolClass) throw new ClassError("notFound");
  return { schoolClass, members };
}

/** Historique d'un élève (formateur, ou l'élève lui-même), 180 jours au plus. */
export async function fetchProgress(
  client: SupabaseClient,
  classId: string,
  userId: string,
): Promise<DayProgress[]> {
  const { data, error } = await client
    .from("class_progress")
    .select(DAY_COLUMNS)
    .eq("class_id", classId)
    .eq("user_id", userId)
    .order("day", { ascending: true })
    .limit(200);
  if (error) fail(error);
  return (data as unknown[]).flatMap((row) => {
    const parsed = parseDay(row);
    return parsed ? [parsed] : [];
  });
}

/**
 * Fiche d'un élève : sa classe, ses chiffres et son historique. Historique
 * `null` si le serveur n'a pas encore la fiche élève.
 */
export async function fetchStudent(
  client: SupabaseClient,
  classId: string,
  userId: string,
): Promise<{
  schoolClass: SchoolClass;
  member: ClassMember;
  progress: DayProgress[] | null;
}> {
  const [classResult, members] = await Promise.all([
    client.from("classes").select(CLASS_COLUMNS).eq("id", classId).limit(1),
    selectMembers(client, classId, userId),
  ]);
  if (classResult.error) fail(classResult.error);
  const schoolClass = parseClass((classResult.data as unknown[])[0]);
  const member = members[0];
  if (!schoolClass || !member) throw new ClassError("notFound");
  let progress: DayProgress[] | null = null;
  try {
    progress = await fetchProgress(client, classId, userId);
  } catch (error) {
    if (!(error instanceof ClassesUnavailableError)) throw error;
  }
  return { schoolClass, member, progress };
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
  stats: StudentStats & StudentDay,
): Promise<number> {
  const base = {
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
  };
  let result: Result = await client.rpc("class_sync", {
    ...base,
    p_weak_keys: stats.weakKeys,
    p_day: stats.day,
    p_day_minutes: stats.minutes,
  });
  // Serveur sans la fiche élève (script …_class_progress.sql pas encore
  // lancé) : les chiffres du jour partent quand même.
  if (result.error?.code === "PGRST202") {
    result = await client.rpc("class_sync", base);
  }
  if (result.error) fail(result.error);
  return typeof result.data === "number" ? result.data : 0;
}

const ASSIGNMENT_COLUMNS =
  "id, class_id, kind, lesson_id, target_wpm, target_accuracy, due_on, created_at";

/** Devoirs de ces classes, du plus récent au plus ancien. */
export async function fetchAssignments(
  client: SupabaseClient,
  classIds: readonly string[],
): Promise<Assignment[]> {
  if (classIds.length === 0) return [];
  const { data, error } = await client
    .from("class_assignments")
    .select(ASSIGNMENT_COLUMNS)
    .in("class_id", classIds)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) fail(error);
  return (data as unknown[]).flatMap((row) => {
    const parsed = parseAssignment(row);
    return parsed ? [parsed] : [];
  });
}

/** Qui a fait ces devoirs (le formateur voit sa classe, l'élève lui-même). */
export async function fetchDone(
  client: SupabaseClient,
  assignmentIds: readonly string[],
): Promise<AssignmentDone[]> {
  if (assignmentIds.length === 0) return [];
  const { data, error } = await client
    .from("class_assignment_done")
    .select("assignment_id, user_id, done_at, wpm, accuracy")
    .in("assignment_id", assignmentIds)
    .limit(5000);
  if (error) fail(error);
  return (data as unknown[]).flatMap((row) => {
    const parsed = parseDone(row);
    return parsed ? [parsed] : [];
  });
}

export async function assign(
  client: SupabaseClient,
  classId: string,
  homework:
    | { kind: "lesson"; lessonId: string; dueOn: string | null }
    | {
        kind: "speed";
        targetWpm: number;
        targetAccuracy: number;
        dueOn: string | null;
      },
): Promise<Assignment> {
  const result: Result = await client.rpc("class_assign", {
    p_class: classId,
    p_kind: homework.kind,
    p_lesson_id: homework.kind === "lesson" ? homework.lessonId : null,
    p_target_wpm: homework.kind === "speed" ? homework.targetWpm : null,
    p_target_accuracy:
      homework.kind === "speed" ? homework.targetAccuracy : null,
    p_due_on: homework.dueOn,
  });
  if (result.error) fail(result.error);
  const found = parseAssignment(result.data);
  if (!found) throw new Error("Réponse inattendue du serveur");
  return found;
}

export function unassign(client: SupabaseClient, assignmentId: string) {
  return run(client, "class_unassign", { p_assignment: assignmentId });
}

/** Enregistre un devoir fait ; `false` si le serveur juge l'objectif manqué. */
export async function markDone(
  client: SupabaseClient,
  assignmentId: string,
  proof: { wpm: number; accuracy: number },
): Promise<boolean> {
  const result: Result = await client.rpc("class_assignment_done", {
    p_assignment: assignmentId,
    p_wpm: proof.wpm,
    p_accuracy: proof.accuracy,
  });
  if (result.error) fail(result.error);
  return result.data === true;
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
          fr: "Cette classe est complète (10 élèves). Demande à ton formateur.",
          en: "This class is full (10 students). Ask your teacher.",
        };
      case "tooMany":
        return {
          fr: "Tu as déjà 3 classes : supprime-en une pour en créer une autre.",
          en: "You already have 3 classes: delete one to create another.",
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
      case "tooManyAssignments":
        return {
          fr: "30 devoirs au plus par classe : retire d'abord un ancien devoir.",
          en: "30 assignments at most per class: remove an old one first.",
        };
      case "planRequired":
        return {
          fr: "Il faut l'offre Classe active pour créer une classe ou donner un devoir.",
          en: "You need an active Class plan to create a class or give homework.",
        };
      case "closed":
        return {
          fr: "Cette classe n'accepte plus d'élèves pour le moment. Préviens ton formateur.",
          en: "This class is not taking students right now. Let your teacher know.",
        };
    }
  }
  return {
    fr: "Impossible de joindre le serveur. Vérifie ta connexion et réessaie.",
    en: "Could not reach the server. Check your connection and try again.",
  };
}
