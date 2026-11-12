from django.db.backends.base.base import BaseDatabaseWrapper
from django.db.backends.mysql.base import DatabaseWrapper

# 1. Bypass MySQL version requirement check for older MySQL servers (e.g. MySQL 5.5)
BaseDatabaseWrapper.check_database_version_supported = lambda self: None

# 2. MySQL 5.5 does not support fractional second precision (datetime(6) / time(6))
DatabaseWrapper._data_types["DateTimeField"] = "datetime"
DatabaseWrapper._data_types["TimeField"] = "time"
