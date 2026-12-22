import { neon } from '@neondatabase/serverless';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    'DATABASE_URL environment variable is missing. Please configure it in your environment or .env file.'
  );
}

export const sql = neon(connectionString);

export async function checkNeonConnection() {
  try {
    const result = await sql`SELECT 1 as connected, NOW() as server_time;`;
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error?.message || 'Database connection error' };
  }
}
