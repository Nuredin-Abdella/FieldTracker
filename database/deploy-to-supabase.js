#!/usr/bin/env node

/**
 * Deploy Database to Supabase
 * 
 * This script automatically runs all migrations on your Supabase database.
 * 
 * Usage:
 *   npm run deploy:supabase
 *   
 * Requirements:
 *   DATABASE_URL set in .env file
 *   pg package installed
 */

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

// Load environment variables
require('dotenv').config();

// Validate DATABASE_URL
if (!process.env.DATABASE_URL) {
  console.error('❌ Error: DATABASE_URL not set in .env file');
  console.error('Please copy .env.supabase.example to .env and update with your Supabase details');
  process.exit(1);
}

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const migrationsDir = path.join(__dirname, 'migrations');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function getMigrationFiles() {
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.match(/^\d{3}_.*\.sql$/) && !f.includes('rollback'))
    .sort();
  
  return files;
}

async function runMigrations() {
  try {
    log('\n🚀 Deploying to Supabase...', 'cyan');
    log(`📡 Connecting to: ${process.env.DB_HOST}`, 'cyan');
    
    // Connect to database
    await client.connect();
    log('✓ Connected to Supabase', 'green');
    
    // Get migration files
    const migrations = await getMigrationFiles();
    
    if (migrations.length === 0) {
      log('⚠️  No migration files found', 'yellow');
      process.exit(0);
    }
    
    log(`\n📋 Found ${migrations.length} migrations to run\n`, 'cyan');
    
    // Run each migration
    let successCount = 0;
    for (let i = 0; i < migrations.length; i++) {
      const migration = migrations[i];
      const filePath = path.join(migrationsDir, migration);
      
      try {
        log(`[${i + 1}/${migrations.length}] Running: ${migration}...`, 'cyan');
        
        const sql = fs.readFileSync(filePath, 'utf8');
        await client.query(sql);
        
        log(`✓ ${migration} completed`, 'green');
        successCount++;
      } catch (error) {
        log(`✗ ${migration} failed`, 'red');
        log(`  Error: ${error.message}`, 'red');
        
        // Ask user if they want to continue
        if (process.env.SKIP_ERRORS !== 'true') {
          throw error;
        }
      }
    }
    
    log(`\n📊 Results:`, 'cyan');
    log(`   Successful: ${successCount}/${migrations.length}`, 'green');
    
    if (successCount === migrations.length) {
      log(`\n✓ All migrations completed successfully!`, 'green');
      log(`\n🎉 Your Supabase database is ready to use!`, 'green');
    } else {
      log(`\n⚠️  ${migrations.length - successCount} migrations failed`, 'yellow');
      process.exit(1);
    }
    
    // Verify table creation
    log(`\n🔍 Verifying installation...`, 'cyan');
    const result = await client.query(
      `SELECT count(*) as table_count FROM information_schema.tables 
       WHERE table_schema = 'public'`
    );
    
    const tableCount = parseInt(result.rows[0].table_count);
    if (tableCount === 9) {
      log(`✓ All 9 tables created`, 'green');
    } else {
      log(`⚠️  Expected 9 tables, found ${tableCount}`, 'yellow');
    }
    
  } catch (error) {
    log(`\n❌ Deployment failed:`, 'red');
    log(`   ${error.message}`, 'red');
    process.exit(1);
  } finally {
    await client.end();
  }
}

// Run migrations
runMigrations();
