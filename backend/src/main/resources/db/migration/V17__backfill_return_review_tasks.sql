INSERT INTO staff_tasks (id, task_type, resource_id, permission_group, status)
SELECT r.id, 'RETURN_REVIEW', r.id, 'SUPPORT', 'PENDING'
FROM return_requests r
WHERE r.status = 'REQUESTED'
AND NOT EXISTS (SELECT 1 FROM staff_tasks t WHERE t.resource_id = r.id AND t.task_type = 'RETURN_REVIEW');
