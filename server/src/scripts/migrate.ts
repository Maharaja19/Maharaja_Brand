import mongoose from 'mongoose';
import { connectDB } from '../config/database';
import { env } from '../config/env';

async function runMigrations(): Promise<void> {
  console.log('Running migrations...');

  await connectDB();

  // Migration 1: Ensure all products have proper indexes
  console.log('Migration 1: Checking product indexes...');
  const productIndexes = await mongoose.connection.db?.collection('products').indexes();
  console.log('Current product indexes:', productIndexes);

  // Migration 2: Ensure all orders have proper indexes
  console.log('Migration 2: Checking order indexes...');
  const orderIndexes = await mongoose.connection.db?.collection('orders').indexes();
  console.log('Current order indexes:', orderIndexes);

  // Migration 3: Update any legacy data
  console.log('Migration 3: Checking for legacy data...');
  // Add any data migration logic here

  console.log('Migrations completed!');
  process.exit(0);
}

runMigrations().catch((error) => {
  console.error('Migration failed:', error);
  process.exit(1);
});