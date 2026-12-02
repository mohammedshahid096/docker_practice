#!/bin/bash
# replica-init.sh
set -e

# Wait for the primary database to be ready
echo "Waiting for primary to be ready..."
until pg_isready -h primary -p 5432 -U postgres; do
  sleep 2
done

# Check if the replica has already been initialized
if [ ! -f /var/lib/postgresql/data/standby.signal ]; then
    echo "Initializing replica from primary..."
    # -R creates the standby.signal file and adds primary_conninfo to postgresql.auto.conf
    pg_basebackup -h primary -U replicator -D /var/lib/postgresql/data -Fp -Xs -R -P
    echo "Replica initialized successfully."
else
    echo "Replica already initialized. Starting normally."
fi

# Execute the default postgres entrypoint
exec docker-entrypoint.sh "$@"