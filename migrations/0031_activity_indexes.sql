CREATE INDEX activities_newest_by_group ON activities (group_id, -id);

CREATE INDEX activities_newest_by_opportunity ON activities (opportunity_id, -id);

CREATE INDEX activities_latest_by_kind ON activities (group_id, kind, opportunity_id, id);

DROP INDEX activities_by_group;
