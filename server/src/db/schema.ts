import { pgTable, serial, text, integer, timestamp, boolean } from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull().default('member'),   // 'member' | 'admin'
  passwordHash: text('password_hash'),              // null for Google-only accounts
  googleId: text('google_id').unique(),
  xp: integer('xp').notNull().default(0),
  rank: integer('rank').notNull().default(0),
  usn: text('usn'),
  department: text('department'),
  year: text('year'),
  semester: text('semester'),
  githubUrl: text('github_url'),
  linkedinUrl: text('linkedin_url'),
  avatar: text('avatar'),
  // Map to existing production columns to avoid destructive migration
  leetcodeProfile: text('leetcode_url'),
  leetcodeSolved: integer('leetcode_solved').notNull().default(0),
  leetcodeRating: integer('leetcode_rating').notNull().default(0),
  track: text('track').notNull().default('Fullstack'),
  resetToken: text('reset_token'),
  resetTokenExpiry: timestamp('reset_token_expiry'),
  createdAt: timestamp('created_at').defaultNow(),
})

export const announcements = pgTable('announcements', {
  id: text('id').primaryKey(),
  text: text('text').notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
})

export const teamMembers = pgTable('team_members', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  role: text('role').notNull(),
  dept: text('department').notNull(),
  githubUrl: text('github_url'),
  instagramUrl: text('instagram_url'),
  linkedinUrl: text('linkedin_url'),
  tier: text('category').notNull().default('Core'),
  year: text('year').notNull().default('2025-26'),
  image: text('image'),
})

export const developers = pgTable('developers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  role: text('role').notNull(),
  dept: text('department').notNull().default('CSE'),
  year: text('year').notNull().default('2025-26'),
  bio: text('bio').notNull().default(''),
  highlights: text('highlights').array().notNull().default([]),
  githubUrl: text('github_url'),
  linkedinUrl: text('linkedin_url'),
  instagramUrl: text('instagram_url'),
  image: text('image'),
  isFounder: boolean('is_founder').notNull().default(false),
})

export const events = pgTable('events', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  date: text('date').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  slots: integer('slots').notNull(),
  total: integer('total').notNull(),
  status: text('status').notNull().default('Open'),
  location: text('location').notNull(),
  accent: text('accent').notNull().default('#22d3ee'),
  image: text('image'),
  platform: text('platform'),
  externalUrl: text('external_url'),
  benefits: text('benefits').array().notNull().default([]),
  schedule: text('schedule').array().notNull().default([]),
  requirements: text('requirements').array().notNull().default([]),
  enrollmentXp: integer('enrollment_xp').notNull().default(0),
  startsAt: timestamp('starts_at'),
  endsAt: timestamp('ends_at'),
  registrationDeadline: timestamp('registration_deadline'),
  published: boolean('published').notNull().default(true),
  cancelled: boolean('cancelled').notNull().default(false),
  waitlistEnabled: boolean('waitlist_enabled').notNull().default(true),
  approvalRequired: boolean('approval_required').notNull().default(false),
  venueUrl: text('venue_url'),
  organizerName: text('organizer_name'),
  organizerContact: text('organizer_contact'),
  prizes: text('prizes').array().notNull().default([]),
  faqs: text('faqs').array().notNull().default([]),
  rules: text('rules').array().notNull().default([]),
  sponsors: text('sponsors').array().notNull().default([]),
  tags: text('tags').array().notNull().default([]),
  maxTeamSize: integer('max_team_size').notNull().default(4),
  minTeamSize: integer('min_team_size').notNull().default(1),
  judgingCriteria: text('judging_criteria').array().notNull().default([]),
  votingEnabled: boolean('voting_enabled').notNull().default(false),
  submissionsLocked: boolean('submissions_locked').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
})

export const challenges = pgTable('challenges', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  difficulty: text('difficulty').notNull(),
  xp: integer('xp').notNull(),
  pool: integer('pool').notNull(),
  completions: integer('completions').notNull().default(0),
  participants: integer('participants').notNull().default(0),
  tags: text('tags').array().notNull().default([]),
  description: text('description').notNull(),
  requirements: text('requirements').array().notNull().default([]),
  timeline: text('timeline').array().notNull().default([]),
  prizes: text('prizes').array().notNull().default([]),
  status: text('status').notNull().default('Open'),
  image: text('image'),
  enrollmentXp: integer('enrollment_xp').notNull().default(0),
  externalUrl: text('external_url'),
  endsAt: timestamp('ends_at'),
})

export const projects = pgTable('projects', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  status: text('status').notNull().default('Beta'),
  tech: text('tech').array().notNull().default([]),
  stars: integer('stars').notNull().default(0),
  forks: integer('forks').notNull().default(0),
  img: text('img').notNull().default(''),
  githubUrl: text('github_url'),
})

export const gallery = pgTable('gallery', {
  id: text('id').primaryKey(),
  tag: text('tag').notNull(),
  year: text('year').notNull(),
  label: text('label').notNull(),
  span: text('span').notNull().default(''),
  img: text('img').notNull(),
  driveUrl: text('drive_url'),
  eventTitle: text('event_title'),
  date: text('date'),
})

// Join tables for many-to-many
export const userEnrolledEvents = pgTable('user_enrolled_events', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  eventId: text('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  enrolledAt: timestamp('enrolled_at').defaultNow(),
  position: integer('position'),
  awardXp: integer('award_xp').notNull().default(0),
  regStatus: text('reg_status').notNull().default('confirmed'), // 'confirmed' | 'waitlisted' | 'pending' | 'rejected' | 'cancelled'
  ticketCode: text('ticket_code'),
  checkedIn: boolean('checked_in').notNull().default(false),
  checkedInAt: timestamp('checked_in_at'),
  college: text('college'),
  department: text('department'),
  notes: text('notes'),
})

export const userActiveChallenges = pgTable('user_active_challenges', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  challengeId: text('challenge_id').notNull().references(() => challenges.id, { onDelete: 'cascade' }),
  completed: boolean('completed').notNull().default(false),
  verified: boolean('verified').notNull().default(false),
  enrolledAt: timestamp('enrolled_at').defaultNow(),
  position: integer('position'),
  awardXp: integer('award_xp').notNull().default(0),
})

// Event Teams (Hackathons & Competitions)
export const eventTeams = pgTable('event_teams', {
  id: text('id').primaryKey(),
  eventId: text('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  inviteCode: text('invite_code').notNull().unique(),
  leaderId: text('leader_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  lookingForTeammates: boolean('looking_for_teammates').notNull().default(false),
  skillsNeeded: text('skills_needed').array().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow(),
})

export const eventTeamMembers = pgTable('event_team_members', {
  teamId: text('team_id').notNull().references(() => eventTeams.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: text('role').notNull().default('Member'),
  joinedAt: timestamp('joined_at').defaultNow(),
})

// Hackathon / Competition Project Submissions
export const eventSubmissions = pgTable('event_submissions', {
  id: text('id').primaryKey(),
  eventId: text('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  teamId: text('team_id').references(() => eventTeams.id, { onDelete: 'set null' }),
  submitterId: text('submitter_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description').notNull(),
  repoUrl: text('repo_url'),
  demoUrl: text('demo_url'),
  videoUrl: text('video_url'),
  images: text('images').array().notNull().default([]),
  techStack: text('tech_stack').array().notNull().default([]),
  totalScore: integer('total_score').notNull().default(0),
  award: text('award'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
})

// Private Judging Scores (Protected: Organizers/Judges only)
export const eventScores = pgTable('event_scores', {
  id: text('id').primaryKey(),
  submissionId: text('submission_id').notNull().references(() => eventSubmissions.id, { onDelete: 'cascade' }),
  judgeId: text('judge_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  criteriaJson: text('criteria_json').notNull().default('{}'),
  totalScore: integer('total_score').notNull().default(0),
  feedback: text('feedback'),
  createdAt: timestamp('created_at').defaultNow(),
})

// Participant / Community Votes for Submissions
export const eventVotes = pgTable('event_votes', {
  submissionId: text('submission_id').notNull().references(() => eventSubmissions.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow(),
})

// Per-Event Organizer Announcements & Scheduled Reminders Log
export const eventAnnouncements = pgTable('event_announcements', {
  id: text('id').primaryKey(),
  eventId: text('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})

// Club & Event Notification Subscriptions
export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow(),
})
