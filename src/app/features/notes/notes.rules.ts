import {
  NoteAssignment,
  validateUniqueNoteMapping,
} from '../../core/utils/financial-rules';
import { StandaloneNoteItem, UnifiedNoteNode } from './notes.models';

/**
 * Compares dotted note numbers naturally (e.g. "1" < "1.1" < "1.2" < "1.3.1" < "8" < "10" < "31").
 */
export function compareNoteNumbers(a: string, b: string): number {
  const partsA = a
    .trim()
    .split('.')
    .map((p) => {
      const n = Number(p);
      return Number.isFinite(n) ? n : p.toLowerCase();
    });
  const partsB = b
    .trim()
    .split('.')
    .map((p) => {
      const n = Number(p);
      return Number.isFinite(n) ? n : p.toLowerCase();
    });

  const maxLen = Math.max(partsA.length, partsB.length);
  for (let i = 0; i < maxLen; i++) {
    const va = partsA[i];
    const vb = partsB[i];
    if (va === undefined) return -1;
    if (vb === undefined) return 1;
    if (va === vb) continue;
    if (typeof va === 'number' && typeof vb === 'number') {
      return va - vb;
    }
    return String(va).localeCompare(String(vb));
  }
  return 0;
}

/**
 * Builds a sorted hierarchical tree from flat unified note items using parentId.
 */
export function buildNoteHierarchy(
  flatNotes: readonly Omit<UnifiedNoteNode, 'children'>[],
): UnifiedNoteNode[] {
  const map = new Map<string, Omit<UnifiedNoteNode, 'children'> & { children: UnifiedNoteNode[] }>();
  for (const note of flatNotes) {
    map.set(note.id, { ...note, children: [] });
  }

  const roots: (Omit<UnifiedNoteNode, 'children'> & { children: UnifiedNoteNode[] })[] = [];

  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortRecursive = (
    list: (Omit<UnifiedNoteNode, 'children'> & { children: UnifiedNoteNode[] })[],
  ): UnifiedNoteNode[] => {
    list.sort((a, b) => compareNoteNumbers(a.noteNumber, b.noteNumber));
    for (const item of list) {
      if (item.children.length > 0) {
        sortRecursive(
          item.children as (Omit<UnifiedNoteNode, 'children'> & { children: UnifiedNoteNode[] })[],
        );
      }
    }
    return list;
  };

  return sortRecursive(roots);
}

/**
 * Returns true when assigning proposedParentId would create a cycle for currentId.
 * Existing cycles in the parent chain are treated as invalid as well.
 */
export function wouldCreateNoteCycle(
  currentId: string | null,
  proposedParentId: string | null,
  notes: readonly { readonly id: string; readonly parentId: string | null }[],
): boolean {
  if (!proposedParentId) {
    return false;
  }

  const notesById = new Map(notes.map((note) => [note.id, note]));
  const visited = new Set<string>();
  let cursor: string | null = proposedParentId;

  while (cursor) {
    if ((currentId && cursor === currentId) || visited.has(cursor)) {
      return true;
    }
    visited.add(cursor);
    cursor = notesById.get(cursor)?.parentId ?? null;
  }

  return false;
}

/**
 * Filters a note tree by note number or title while preserving parent chains of matching descendants.
 */
export function filterNoteTree(
  nodes: readonly UnifiedNoteNode[],
  rawQuery: string,
): UnifiedNoteNode[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    return [...nodes];
  }

  const results: UnifiedNoteNode[] = [];
  for (const node of nodes) {
    const selfMatches =
      node.noteNumber.toLowerCase().includes(query) ||
      node.title.toLowerCase().includes(query) ||
      node.sourceLabel.toLowerCase().includes(query);

    const filteredChildren = filterNoteTree(node.children, query);

    if (selfMatches || filteredChildren.length > 0) {
      results.push({
        ...node,
        children: selfMatches && filteredChildren.length === 0 ? node.children : filteredChildren,
      });
    }
  }

  return results;
}

/**
 * Finds a note node by id inside a hierarchical tree.
 */
export function findNoteInTree(
  nodes: readonly UnifiedNoteNode[],
  id: string | null,
): UnifiedNoteNode | null {
  if (!id) {
    return null;
  }
  for (const node of nodes) {
    if (node.id === id) {
      return node;
    }
    const found = findNoteInTree(node.children, id);
    if (found) {
      return found;
    }
  }
  return null;
}

/**
 * Collects standalone note assignments for cross-statement duplicate note checks.
 */
export function collectStandaloneNoteAssignments(
  notes: readonly StandaloneNoteItem[],
): readonly NoteAssignment[] {
  const assignments: NoteAssignment[] = [];
  for (const note of notes) {
    const trimmed = note.noteNumber.trim();
    if (trimmed) {
      assignments.push({
        locationId: note.id,
        locationLabel: `${note.title} (Notes)`,
        noteNumber: trimmed,
      });
    }
  }
  return assignments;
}

/**
 * Validates note number and title against all note assignments across Balance Sheet,
 * Income Statement, Cash Flow, and Standalone Notes.
 */
export function validateNoteDraft(
  noteNumber: string,
  title: string,
  currentLocationId: string,
  allAssignments: readonly NoteAssignment[],
): { isValid: boolean; noteNumberError: string | null; titleError: string | null } {
  const trimmedNum = noteNumber.trim();
  const trimmedTitle = title.trim();

  let noteNumberError: string | null = null;
  if (!trimmedNum) {
    noteNumberError = 'Note number is required.';
  } else {
    const dup = validateUniqueNoteMapping(trimmedNum, currentLocationId, allAssignments);
    if (dup.isDuplicate && dup.message) {
      noteNumberError = dup.message;
    }
  }

  const titleError = !trimmedTitle ? 'Note title is required.' : null;

  return {
    isValid: !noteNumberError && !titleError,
    noteNumberError,
    titleError,
  };
}

/**
 * Returns the disclosed amount for a leaf note or the signed sum of its nested notes.
 * Parent values remain the display value only while the note has no children.
 */
export function getEffectiveNoteAmounts(
  node: UnifiedNoteNode,
): { current: number; prior: number } {
  if (node.children.length === 0) {
    return {
      current: Number.isFinite(node.currentAmount) ? node.currentAmount : 0,
      prior: Number.isFinite(node.priorAmount) ? node.priorAmount : 0,
    };
  }
  let current = 0;
  let prior = 0;
  for (const child of node.children) {
    const amounts = getEffectiveNoteAmounts(child);
    current += amounts.current;
    prior += amounts.prior;
  }
  return {
    current: Object.is(current, -0) ? 0 : current,
    prior: Object.is(prior, -0) ? 0 : prior,
  };
}

/**
 * Computes summary table totals across direct children, rolling nested note groups to their leaf values.
 */
export function calculateChildSummaryTotals(
  node: UnifiedNoteNode,
): { current: number; prior: number } {
  let current = 0;
  let prior = 0;
  for (const child of node.children) {
    const amounts = getEffectiveNoteAmounts(child);
    current += amounts.current;
    prior += amounts.prior;
  }
  return {
    current: Object.is(current, -0) ? 0 : current,
    prior: Object.is(prior, -0) ? 0 : prior,
  };
}

export type NotePeriodTotalsMap = ReadonlyMap<
  string,
  { readonly current: number; readonly prior: number }
>;

/**
 * Computes recursive signed totals for every parentId referenced by standalone notes.
 * Parents with children roll up strictly from their descendants (no double counting).
 * Guarded against malformed cyclic parentId chains.
 */
export function buildNestedStandaloneChildTotals(
  notes: readonly StandaloneNoteItem[],
): NotePeriodTotalsMap {
  if (notes.length === 0) {
    return new Map();
  }

  const childrenByParentId = new Map<string, StandaloneNoteItem[]>();
  for (const note of notes) {
    if (!note.parentId) {
      continue;
    }
    const list = childrenByParentId.get(note.parentId);
    if (list) {
      list.push(note);
    } else {
      childrenByParentId.set(note.parentId, [note]);
    }
  }

  if (childrenByParentId.size === 0) {
    return new Map();
  }

  const computeEffective = (
    note: StandaloneNoteItem,
    visiting: Set<string>,
  ): { current: number; prior: number } => {
    if (visiting.has(note.id)) {
      return { current: 0, prior: 0 };
    }
    const kids = childrenByParentId.get(note.id);
    if (!kids || kids.length === 0) {
      return {
        current: Number.isFinite(note.currentAmount) ? note.currentAmount : 0,
        prior: Number.isFinite(note.priorAmount) ? note.priorAmount : 0,
      };
    }

    visiting.add(note.id);
    let current = 0;
    let prior = 0;
    for (const kid of kids) {
      const amounts = computeEffective(kid, visiting);
      current += amounts.current;
      prior += amounts.prior;
    }
    visiting.delete(note.id);
    return {
      current: Object.is(current, -0) ? 0 : current,
      prior: Object.is(prior, -0) ? 0 : prior,
    };
  };

  const totals = new Map<string, { readonly current: number; readonly prior: number }>();
  for (const [parentId, directChildren] of childrenByParentId.entries()) {
    const visiting = new Set<string>([parentId]);
    let current = 0;
    let prior = 0;
    for (const child of directChildren) {
      const amounts = computeEffective(child, visiting);
      current += amounts.current;
      prior += amounts.prior;
    }
    totals.set(parentId, {
      current: Object.is(current, -0) ? 0 : current,
      prior: Object.is(prior, -0) ? 0 : prior,
    });
  }

  return totals;
}

