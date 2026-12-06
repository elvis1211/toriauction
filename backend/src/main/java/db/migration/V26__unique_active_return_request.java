package db.migration;

import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;

public class V26__unique_active_return_request extends BaseJavaMigration {
    @Override
    public void migrate(Context context) throws Exception {
        var connection = context.getConnection();
        if ("PostgreSQL".equals(connection.getMetaData().getDatabaseProductName())) {
            try (var statement = connection.createStatement()) {
                statement.execute("""
                        CREATE UNIQUE INDEX uq_return_requests_non_rejected
                        ON return_requests (order_id)
                        WHERE status <> 'REJECTED'
                        """);
            }
        }
    }
}
