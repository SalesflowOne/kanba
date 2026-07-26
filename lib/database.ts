import { supabase } from './supabase';
import { KB } from './kb-tables';

// Environment configuration
const DATABASE_PROVIDER = process.env.DATABASE_PROVIDER || 'supabase';
const USE_POSTGRES = DATABASE_PROVIDER === 'postgresql';

// PostgreSQL adapter (optional local path)
let postgresAdapter: any = null;
let postgresHelpers: any = null;

if (USE_POSTGRES) {
  try {
    const postgresModule = require('./adapters/postgres');
    postgresAdapter = postgresModule.postgresAdapter;
    postgresHelpers = postgresModule.postgresHelpers;
  } catch (error) {
    console.warn('PostgreSQL adapter not available, falling back to Supabase:', error);
  }
}

// Database interface that matches Supabase's structure
export interface DatabaseAdapter {
  profiles: {
    select: (columns?: string) => any;
    insert: (data: any) => Promise<{ data: any; error: any }>;
    update: (data: any) => Promise<{ data: any; error: any }>;
    delete: () => Promise<{ data: any; error: any }>;
  };
  projects: {
    select: (columns?: string) => any;
    insert: (data: any) => Promise<{ data: any; error: any }>;
    update: (data: any) => Promise<{ data: any; error: any }>;
    delete: () => Promise<{ data: any; error: any }>;
  };
  columns: {
    select: (columns?: string) => any;
    insert: (data: any) => Promise<{ data: any; error: any }>;
    update: (data: any) => Promise<{ data: any; error: any }>;
    delete: () => Promise<{ data: any; error: any }>;
  };
  tasks: {
    select: (columns?: string) => any;
    insert: (data: any) => Promise<{ data: any; error: any }>;
    update: (data: any) => Promise<{ data: any; error: any }>;
    delete: () => Promise<{ data: any; error: any }>;
  };
}

// Supabase adapter implementation (kb_* tables on One OS)
const supabaseAdapter: DatabaseAdapter = {
  profiles: {
    select: (columns = '*') => supabase.from(KB.profiles).select(columns),
    insert: (data) => supabase.from(KB.profiles).insert(data),
    update: (data) => supabase.from(KB.profiles).update(data),
    delete: () => supabase.from(KB.profiles).delete(),
  },
  projects: {
    select: (columns = '*') => supabase.from(KB.projects).select(columns),
    insert: (data) => supabase.from(KB.projects).insert(data),
    update: (data) => supabase.from(KB.projects).update(data),
    delete: () => supabase.from(KB.projects).delete(),
  },
  columns: {
    select: (columns = '*') => supabase.from(KB.columns).select(columns),
    insert: (data) => supabase.from(KB.columns).insert(data),
    update: (data) => supabase.from(KB.columns).update(data),
    delete: () => supabase.from(KB.columns).delete(),
  },
  tasks: {
    select: (columns = '*') => supabase.from(KB.tasks).select(columns),
    insert: (data) => supabase.from(KB.tasks).insert(data),
    update: (data) => supabase.from(KB.tasks).update(data),
    delete: () => supabase.from(KB.tasks).delete(),
  },
};

// Export the appropriate adapter based on environment
export const db: DatabaseAdapter = USE_POSTGRES && postgresAdapter ? postgresAdapter : supabaseAdapter;

// Helper functions for common operations
export const dbHelpers = {
  // Get user's projects with columns and tasks
  async getUserProjects(userId: string) {
    if (USE_POSTGRES && postgresHelpers) {
      return postgresHelpers.getUserProjects(userId);
    }

    const { data: projects, error } = await supabase
      .from(KB.projects)
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) throw error;

    for (const project of projects || []) {
      const { data: columns } = await supabase
        .from(KB.columns)
        .select('*')
        .eq('project_id', project.id)
        .order('position');

      if (columns) {
        for (const column of columns) {
          const { data: tasks } = await supabase
            .from(KB.tasks)
            .select('*')
            .eq('column_id', column.id)
            .order('position');
          (column as any).tasks = tasks || [];
        }
        (project as any).columns = columns;
      }
    }

    return projects;
  },

  // Create a new project with default columns
  async createProject(userId: string, name: string, description?: string) {
    if (USE_POSTGRES && postgresHelpers) {
      return postgresHelpers.createProject(userId, name, description);
    }

    const { data: project, error } = await supabase
      .from(KB.projects)
      .insert({
        name,
        description,
        user_id: userId,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      })
      .select()
      .single();

    if (error) throw error;
    return project;
  },

  // Update task position (for drag and drop)
  async updateTaskPosition(taskId: string, columnId: string, position: number) {
    if (USE_POSTGRES && postgresHelpers) {
      return postgresHelpers.updateTaskPosition(taskId, columnId, position);
    }

    const { error } = await supabase
      .from(KB.tasks)
      .update({ column_id: columnId, position })
      .eq('id', taskId);

    if (error) throw error;
  },

  // Search users (for team invites) — shared One OS auth.users via kb_user_search
  async searchUsers(query: string) {
    const { data, error } = await supabase
      .from(KB.userSearch)
      .select('*')
      .ilike('email', `%${query}%`)
      .limit(10);

    if (error) throw error;
    return data;
  },
};

export { USE_POSTGRES, DATABASE_PROVIDER };
