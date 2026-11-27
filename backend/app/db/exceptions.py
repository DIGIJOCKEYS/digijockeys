from __future__ import annotations


class DatabaseOperationError(Exception):
    """Safe, public-facing description of a database operation failure."""

    code = "database_unavailable"
    message = "The database operation could not be completed."

    def __init__(self) -> None:
        super().__init__(self.message)


class DatabaseNotConfiguredError(DatabaseOperationError):
    code = "database_not_configured"
    message = "Supabase database access is not configured."


class DatabaseClientInitializationError(DatabaseOperationError):
    code = "database_client_initialization_failed"
    message = "The database client could not be initialized."


class DatabaseUnavailableError(DatabaseOperationError):
    code = "database_unavailable"
    message = "The database operation could not be completed."


class DatabaseQueryTimeoutError(DatabaseOperationError):
    code = "database_timeout"
    message = "The database operation exceeded its time limit."


class DatabaseConstraintViolationError(DatabaseOperationError):
    code = "database_constraint_violation"
    message = "The snapshot does not satisfy database constraints."


class DatabaseAuthorizationError(DatabaseOperationError):
    code = "database_authorization_failed"
    message = "The database rejected the operation."


class DatabaseInvalidSnapshotError(DatabaseOperationError):
    code = "invalid_snapshot"
    message = "The monitoring snapshot does not match its source schema."


class DatabaseInvalidQueryError(DatabaseOperationError):
    code = "invalid_snapshot_query"
    message = "The snapshot query filters or pagination values are invalid."


class DatabaseInvalidResponseError(DatabaseOperationError):
    code = "invalid_database_response"
    message = "The database returned data that did not match the expected schema."
