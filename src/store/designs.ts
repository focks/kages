// Workspace designs as store records: the validated definition plus the bookkeeping the brief already uses
// (revision for optimistic writes, who and when). Pure types and helpers; permissions and persistence live in
// the store, exactly as for the brief.
import type { DesignDef } from "../engine/design.ts";
import { bookOf, liteDef, type DesignBook } from "../engine/design-system/system.ts";

export interface DesignRecord {
  id: string;
  def: DesignDef;
  revision: number;
  /** The design new Kages start in. At most one record holds it. */
  default?: boolean;
  updatedAt: string;
  updatedBy: string;
  /** The design-system Kage this record indexes. Absent on a record from before design systems were Kages
   *  (#61): such a record keeps its def and book here until migrate_designs turns it into a Kage. */
  kage?: string;
}

export const MAX_DESIGNS = 50;

/** A design's brand book as persisted (kage_design_books): README, sections and the full tokens. Kept apart from
 *  the record because every workspace load reads every record, and only design reads need the book. */
export interface DesignBookRow extends DesignBook { id: string }

/** A record as stored: render data only (see liteDef). `book` is the pre-migration form, where the book rode
 *  inside the record because kage_design_books did not exist yet; restore lifts it out again. */
export type StoredDesignRecord = DesignRecord & { book?: DesignBook };

export function splitDesign(rec: DesignRecord): { record: DesignRecord; book: DesignBookRow } {
  return { record: { ...rec, def: liteDef(rec.def) }, book: { id: rec.id, ...bookOf(rec.def) } };
}

/** Fold a book back into its record. Book fields replace the lite ones (the book's tokens carry usage notes). */
export function joinDesign(rec: DesignRecord, book: DesignBook): DesignRecord {
  const { readme, sections, tokens } = book;
  const { readme: _r, sections: _s, ...def } = rec.def;
  return { ...rec, def: { ...def, ...(readme ? { readme } : {}), ...(sections?.length ? { sections } : {}), ...(tokens ? { tokens } : {}) } };
}
