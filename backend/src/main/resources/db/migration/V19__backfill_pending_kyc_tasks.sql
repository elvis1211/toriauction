INSERT INTO staff_tasks (id, task_type, resource_id, permission_group, status)
SELECT p.id, 'SELLER_KYC_REVIEW', p.id, 'REVIEW', 'PENDING'
FROM identity_profiles p
WHERE p.status = 'PENDING'
AND NOT EXISTS (SELECT 1 FROM staff_tasks t WHERE t.resource_id = p.id AND t.task_type = 'SELLER_KYC_REVIEW' AND t.status <> 'COMPLETED');
