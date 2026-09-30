-- Global search index (Cmd+K). Maintained by the API on every create/update/delete.
CREATE VIRTUAL TABLE IF NOT EXISTS `search_index` USING fts5(
  user_id UNINDEXED,
  entity_type UNINDEXED,
  entity_id UNINDEXED,
  title,
  body,
  tokenize = 'unicode61 remove_diacritics 2'
);
