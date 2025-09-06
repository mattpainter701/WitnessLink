import { initializeDatabase } from '../models/database';
import dotenv from 'dotenv';

dotenv.config();

async function init() {
  console.log('Initializing database schema...');
  
  try {
    await initializeDatabase();
    console.log('Database initialization completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  }
}

init();