import type { Operator } from "./types";

export function normalizeOperatorSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/gi, "l")
    .toLowerCase();
}

/**
 * Returns a relevance tier for an Operator matching `rawQuery`, or `null` if no match.
 * Lower values rank higher:
 *   0 = exact match on name / latinName / cnName / slug
 *   1 = starts with query on name / latinName / cnName / slug
 *   2 = word-boundary prefix match in name / latinName / slug
 *   3 = substring match anywhere in name / latinName / cnName / slug
 *   4 = metadata match (branch, class, faction, race, gender, position, birthplace, illustrator, tags)
 */
export function getOperatorSearchRank(
  op: Operator,
  rawQuery: string,
  options?: { includeMetadata?: boolean },
): number | null {
  const q = normalizeOperatorSearchText(rawQuery.trim());
  if (!q) return 0;

  const names = [op.name, op.latinName, op.cnName, op.slug]
    .filter((v): v is string => Boolean(v))
    .map(normalizeOperatorSearchText);

  if (names.some((n) => n === q)) return 0;
  if (names.some((n) => n.startsWith(q))) return 1;

  for (const n of names) {
    let idx = n.indexOf(q);
    while (idx !== -1) {
      if (idx > 0 && /[\s\-_'·()]/.test(n[idx - 1]!)) {
        return 2;
      }
      idx = n.indexOf(q, idx + 1);
    }
  }

  if (names.some((n) => n.includes(q))) return 3;

  if (options?.includeMetadata) {
    const metaFields = [
      op.branch,
      op.operatorClass,
      op.faction,
      op.gender,
      op.race,
      op.position,
      op.infectionStatus,
      op.birthplace,
      op.illustrator,
      ...(op.tags ?? []),
    ]
      .filter((v): v is string => Boolean(v))
      .map(normalizeOperatorSearchText);

    if (metaFields.some((m) => m.includes(q))) {
      return 4;
    }
  }

  return null;
}

export function searchAndRankOperators(
  operators: Operator[],
  rawQuery: string,
  options?: {
    includeMetadata?: boolean;
    limit?: number;
  },
): Operator[] {
  const q = rawQuery.trim();
  if (!q) {
    return options?.limit ? operators.slice(0, options.limit) : operators;
  }

  const matched: Array<{ op: Operator; rank: number }> = [];
  for (const op of operators) {
    const rank = getOperatorSearchRank(op, q, {
      includeMetadata: options?.includeMetadata,
    });
    if (rank !== null) {
      matched.push({ op, rank });
    }
  }

  matched.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    const lenDiff = a.op.name.length - b.op.name.length;
    if (lenDiff !== 0) return lenDiff;
    return (a.op.latinName || a.op.name).localeCompare(
      b.op.latinName || b.op.name,
    );
  });

  const sorted = matched.map((m) => m.op);
  return options?.limit ? sorted.slice(0, options.limit) : sorted;
}
