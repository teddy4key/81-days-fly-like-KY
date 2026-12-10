/**
 * Rimline Firestore Security Rules — Dirty Dozen Test Specification
 * Mirrors security_spec.md invariants for local emulator verification.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-User Profile Read',
    operation: 'get',
    path: '/users/athlete_a',
    authUid: 'athlete_b',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'OwnerId Spoofing on Workout Create',
    operation: 'create',
    path: '/users/athlete_a/workoutLogs/log_1',
    authUid: 'athlete_a',
    emailVerified: true,
    payload: { ownerId: 'athlete_b', date: '2026-12-10', weekNumber: 1, dayKey: 'thu' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Field Injection on Profile Create',
    operation: 'create',
    path: '/users/athlete_a',
    authUid: 'athlete_a',
    emailVerified: true,
    payload: { ownerId: 'athlete_a', isAdmin: true, heightCm: 181 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/users/athlete_a',
    authUid: 'athlete_a',
    emailVerified: false,
    payload: { ownerId: 'athlete_a', heightCm: 181 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Client-Forged Timestamp on Metric Create',
    operation: 'create',
    path: '/users/athlete_a/metricLogs/m_1',
    authUid: 'athlete_a',
    emailVerified: true,
    payload: { ownerId: 'athlete_a', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Orphaned Subcollection Write Without Parent Profile',
    operation: 'create',
    path: '/users/athlete_no_profile/workoutLogs/w_1',
    authUid: 'athlete_no_profile',
    emailVerified: true,
    payload: { ownerId: 'athlete_no_profile', date: '2026-12-10' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable CreatedAt Mutation on Profile Update',
    operation: 'update',
    path: '/users/athlete_a',
    authUid: 'athlete_a',
    emailVerified: true,
    payload: { createdAt: '2026-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Path ID Poisoning',
    operation: 'create',
    path: '/users/athlete_a/workoutLogs/bad$id%20poison',
    authUid: 'athlete_a',
    emailVerified: true,
    payload: { ownerId: 'athlete_a' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value Poisoning on Profile Update',
    operation: 'update',
    path: '/users/athlete_a',
    authUid: 'athlete_a',
    emailVerified: true,
    payload: { injurySite: 'unknown_muscle', heightCm: 9999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Oversized Notes String Payload',
    operation: 'create',
    path: '/users/athlete_a/workoutLogs/w_2',
    authUid: 'athlete_a',
    emailVerified: true,
    payload: { ownerId: 'athlete_a', notes: 'x'.repeat(2000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Invalid Shooting Makes Greater Than Attempts',
    operation: 'create',
    path: '/users/athlete_a/shootingLogs/s_1',
    authUid: 'athlete_a',
    emailVerified: true,
    payload: { ownerId: 'athlete_a', totalMade: 120, totalAtt: 100 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-User List Scraping on RecoveryLogs',
    operation: 'list',
    path: '/users/athlete_a/recoveryLogs',
    authUid: 'athlete_b',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
];
