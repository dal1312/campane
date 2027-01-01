export type Session = { day: string; minutes: number; title: string };
const KEY = "campane-diario";

export const dayOf = (date: Date) => date.toLocaleDateString("sv");

export function readDiary(): Session[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(data)
      ? data.filter((item): item is Session => typeof item?.day === "string" && typeof item?.minutes === "number")
      : [];
  } catch {
    return [];
  }
}

/** Registra una sessione di almeno un minuto. */
export function addSession(milliseconds: number, title: string) {
  const minutes = Math.floor(milliseconds / 60_000);
  if (minutes < 1) return;
  try {
    localStorage.setItem(KEY, JSON.stringify([...readDiary(), { day: dayOf(new Date()), minutes, title }].slice(-500)));
  } catch {
    /* archivio non disponibile */
  }
}

export function clearDiary() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* archivio non disponibile */
  }
}

/** Giorni consecutivi con almeno una sessione, fino a oggi (o a ieri se oggi non c'è ancora). */
export function streak(sessions: Session[], today = new Date()) {
  const days = new Set(sessions.map((item) => item.day));
  const cursor = new Date(today);
  if (!days.has(dayOf(cursor))) cursor.setDate(cursor.getDate() - 1);
  let count = 0;
  while (days.has(dayOf(cursor))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}
