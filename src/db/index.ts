import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

let currentPool: Pool | null = null;
let currentDb: NodePgDatabase<typeof schema> | null = null;

// Function to create a new connection pool.
export const createPool = () => {
  const newPool = new Pool({
    host: process.env.SQL_HOST,
    user: process.env.SQL_USER,
    password: process.env.SQL_PASSWORD,
    database: process.env.SQL_DB_NAME,
    connectionTimeoutMillis: 15000,
    idleTimeoutMillis: 1000, // Close idle connections after 1s to keep pool lightweight and prevent stale sockets
    keepAlive: true, // Enable TCP keep-alive
    keepAliveInitialDelayMillis: 5000, // Send keep-alives starting at 5s
    max: 3, // Lightweight pool limit (perfect for serverless/Cloud Run environments)
    maxUses: 50, // Recreate client after 50 uses to keep connections fresh
  });

  // Prevent unhandled pool-level errors from crashing the application
  newPool.on('error', (err) => {
    console.error('Unexpected error on idle SQL pool client:', err);
    recreatePoolOnFailure();
  });

  return newPool;
};

// Safely close the old pool and invalidate the current instances
export const recreatePoolOnFailure = async () => {
  console.log('[DB Proxy] Invalidating and reconstructing database connection pool due to a connection drop...');
  const oldPool = currentPool;
  currentPool = null;
  currentDb = null;
  if (oldPool) {
    try {
      await oldPool.end();
    } catch (e) {
      // Ignored
    }
  }
};

// Retrieve the database instance, initializing it if necessary
export const getDB = (): NodePgDatabase<typeof schema> => {
  if (!currentPool) {
    currentPool = createPool();
    currentDb = drizzle(currentPool, { schema });
  }
  return currentDb;
};

// Initialize Drizzle with the pool proxy.
export const db = new Proxy({} as any, {
  get(target, prop) {
    const databaseInstance = getDB();
    const value = (databaseInstance as any)[prop];
    return typeof value === 'function' ? value.bind(databaseInstance) : value;
  }
}) as unknown as NodePgDatabase<typeof schema>;
