// Small shared helper: every lesson references the centralized Sentinel
// table registry (see data/sentinel/index.js) instead of duplicating its
// own row arrays, so TableReference always renders the same live schema +
// sample data the exercises actually run against.
import { SENTINEL_TABLES } from '../../data/sentinel/index.js';

export function tableRef(name) {
  const entry = SENTINEL_TABLES[name];
  return { ...entry.schema, sample_rows: entry.rows };
}
