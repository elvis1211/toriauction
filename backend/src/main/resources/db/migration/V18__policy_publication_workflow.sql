ALTER TABLE policy_versions ADD COLUMN drafted_by VARCHAR(36);
ALTER TABLE policy_versions ADD COLUMN approved_at TIMESTAMP;
ALTER TABLE policy_versions ADD COLUMN published_by VARCHAR(36);
ALTER TABLE policy_versions ADD COLUMN published_at TIMESTAMP;
