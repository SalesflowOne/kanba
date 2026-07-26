/**
 * Kanba domain tables on the shared One OS Supabase project.
 * Prefixed to avoid colliding with OWeb / Gabriel Health / other constellation schemas.
 */
export const KB = {
  profiles: 'kb_profiles',
  projects: 'kb_projects',
  columns: 'kb_columns',
  tasks: 'kb_tasks',
  projectMembers: 'kb_project_members',
  projectMembersWithProfiles: 'kb_project_members_with_profiles',
  taskComments: 'kb_task_comments',
  activityLogs: 'kb_activity_logs',
  notifications: 'kb_notifications',
  bookmarks: 'kb_bookmarks',
  stripeCustomers: 'kb_stripe_customers',
  stripeSubscriptions: 'kb_stripe_subscriptions',
  stripeOrders: 'kb_stripe_orders',
  stripeUserSubscriptions: 'kb_stripe_user_subscriptions',
  userSearch: 'kb_user_search',
} as const;

export type KbTable = (typeof KB)[keyof typeof KB];
