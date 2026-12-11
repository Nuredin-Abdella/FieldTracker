#!/bin/bash

# PostgreSQL Migration Runner
# This script runs all database migrations in the correct order

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
DB_USER=${1:-postgres}
DB_NAME=${2:-field_tracker_dev}
DB_HOST=${3:-localhost}
DB_PORT=${4:-5432}

# Directories
MIGRATIONS_DIR="database/migrations"

# Check if migrations directory exists
if [ ! -d "$MIGRATIONS_DIR" ]; then
    echo -e "${RED}Error: Migrations directory not found at $MIGRATIONS_DIR${NC}"
    exit 1
fi

# Check if migrations exist
if [ -z "$(ls $MIGRATIONS_DIR/*_[0-9]*.sql 2>/dev/null | grep -v rollback)" ]; then
    echo -e "${RED}Error: No migration files found in $MIGRATIONS_DIR${NC}"
    exit 1
fi

echo -e "${YELLOW}PostgreSQL Migration Runner${NC}"
echo "========================================"
echo "Database: $DB_NAME"
echo "User: $DB_USER"
echo "Host: $DB_HOST:$DB_PORT"
echo ""

# Count total migrations
TOTAL_MIGRATIONS=$(ls $MIGRATIONS_DIR/*_[0-9]*.sql 2>/dev/null | grep -v rollback | wc -l)
echo "Found $TOTAL_MIGRATIONS migrations to run"
echo ""

# Run migrations
MIGRATION_COUNT=0
FAILED_COUNT=0

for migration in $(ls $MIGRATIONS_DIR/*_[0-9]*.sql 2>/dev/null | grep -v rollback | sort); do
    MIGRATION_NAME=$(basename $migration)
    MIGRATION_COUNT=$((MIGRATION_COUNT + 1))
    
    echo -n "[$MIGRATION_COUNT/$TOTAL_MIGRATIONS] Running: $MIGRATION_NAME ... "
    
    # Execute migration
    if psql -U $DB_USER -h $DB_HOST -p $DB_PORT -d $DB_NAME -f $migration > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Success${NC}"
    else
        echo -e "${RED}✗ Failed${NC}"
        FAILED_COUNT=$((FAILED_COUNT + 1))
    fi
done

echo ""
echo "========================================"
echo "Migration Results:"
echo "  Successful: $((TOTAL_MIGRATIONS - FAILED_COUNT))/$TOTAL_MIGRATIONS"
if [ $FAILED_COUNT -gt 0 ]; then
    echo -e "  ${RED}Failed: $FAILED_COUNT${NC}"
    exit 1
else
    echo -e "${GREEN}All migrations completed successfully!${NC}"
fi

# Verify table count
echo ""
echo "Verifying installation..."
TABLE_COUNT=$(psql -U $DB_USER -h $DB_HOST -p $DB_PORT -d $DB_NAME -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';")

if [ "$TABLE_COUNT" -eq "9" ]; then
    echo -e "${GREEN}✓ All 9 tables created successfully${NC}"
else
    echo -e "${YELLOW}! Warning: Expected 9 tables, found $TABLE_COUNT${NC}"
fi

exit 0
