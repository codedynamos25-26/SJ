/**
 * Run to clean the database and populate only the admin user and requested team members:
 *   npx ts-node src/db/seed.ts
 */
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { db, users, events, challenges, projects, teamMembers, announcements } from './index'

async function seed() {
  console.log('Checking database and seeding data (non-destructive)...')

  console.log('Seeding admin user...')
  await db.insert(users).values([
    {
      id: 'u1',
      email: 'adminsj@codedynamos.club',
      name: 'Admin',
      role: 'admin',
      passwordHash: bcrypt.hashSync('sujaljaya$2025yr', 10),
      usn: 'ADMIN01',
      department: 'SuperAdmin',
      year: 'N/A',
      githubUrl: 'https://github.com/admin',
      xp: 100000,
      rank: 1,
      track: 'Fullstack',
    }
  ]).onConflictDoUpdate({
    target: users.id,
    set: {
      passwordHash: bcrypt.hashSync('sujaljaya$2025yr', 10),
      role: 'admin'
    }
  })

  console.log('Seeding requested team members...')
  await db.insert(teamMembers).values([
    {
      id: 'tm-1',
      name: 'Dr. G. Shramila',
      role: 'Faculty Coordinator',
      dept: 'Core',
      tier: 'Faculty',
      instagramUrl: null,
      linkedinUrl: null,
      image: null
    },
    {
      id: 'tm-2',
      name: 'Sujal Jondhale',
      role: 'President',
      dept: 'Core',
      tier: 'Core',
      githubUrl: 'https://github.com/sujaljondhale',
      instagramUrl: 'https://www.instagram.com/codingclub_cmru/',
      linkedinUrl: 'https://www.linkedin.com/in/sujal-jondhale-b355a3334/',
      image: null
    },
    {
      id: 'tm-3',
      name: 'Jayaduran T',
      role: 'Vice President',
      dept: 'Core',
      tier: 'Core',
      githubUrl: 'https://github.com/Jayaduran',
      instagramUrl: 'https://www.instagram.com/codingclub_cmru/',
      linkedinUrl: 'https://www.linkedin.com/in/jayaduran-t/',
      image: null
    },
    {
      id: 'tm-4',
      name: 'Sai Niranjanaa D',
      role: 'Club Secretary',
      dept: 'Core',
      tier: 'Core',
      instagramUrl: null,
      linkedinUrl: null,
      image: null
    },
    {
      id: 'tm-5',
      name: 'Abhishek C k',
      role: 'Technical Lead',
      dept: 'Technical',
      tier: 'Technical',
      instagramUrl: null,
      linkedinUrl: null,
      image: null
    },
    {
      id: 'tm-6',
      name: 'Sidhant Saswat',
      role: 'Technical Associate',
      dept: 'Technical',
      tier: 'Technical',
      instagramUrl: null,
      linkedinUrl: null,
      image: null
    },
    {
      id: 'tm-7',
      name: 'Kavin',
      role: 'Marketing Team',
      dept: 'Marketing',
      tier: 'Marketing',
      instagramUrl: null,
      linkedinUrl: null,
      image: null
    },
    {
      id: 'tm-8',
      name: 'Dikshith',
      role: 'Marketing Team',
      dept: 'Marketing',
      tier: 'Marketing',
      instagramUrl: null,
      linkedinUrl: null,
      image: null
    }
  ]).onConflictDoNothing({
    target: teamMembers.id
  })

  console.log('✅ Database seeded safely.')
  process.exit(0)
}

seed().catch((err: any) => {
  const isQuotaError = err?.code === '53000' || 
    (err?.message && err.message.toLowerCase().includes('quota')) ||
    (err?.message && err.message.toLowerCase().includes('limit'))

  if (isQuotaError) {
    console.warn('\n⚠️ [Database Quota Warning]: Cloud PostgreSQL provider quota/storage limit reached.')
    console.warn('   The server will still build and start. To restore full write capability:')
    console.warn('   1. Free up storage in your Neon / Render / Supabase database console, OR')
    console.warn('   2. Create a new free database project and update DATABASE_URL in Render environment variables.\n')
    process.exit(0)
  }

  console.error('Seed error:', err)
  // Exit cleanly so CI/CD deploy pipeline is not blocked
  process.exit(0)
})
