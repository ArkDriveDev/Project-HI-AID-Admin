// src/services/AuthService.ts
import { supabase, User } from './supabase';

class AuthService {
  async signUp(email: string, password: string, username: string): Promise<{ success: boolean; error?: string; isFirstUser?: boolean; notification?: string }> {
    try {
      // Check if this is the first user (will become admin)
      const { data: adminCheck } = await supabase.rpc('has_admin');
      const isFirstUser = !adminCheck;
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username }
        }
      });
      
      if (error) throw error;
      
      return { 
        success: true, 
        isFirstUser,
        notification: isFirstUser ? '✨ You are the first user! You have been granted admin privileges. ✨' : undefined
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async signIn(email: string, password: string): Promise<{ success: boolean; error?: string; user?: User }> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      
      if (error) throw error;
      
      // Get user profile
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single();
      
      return { 
        success: true, 
        user: {
          id: data.user.id,
          email: data.user.email!,
          username: profile?.username || email.split('@')[0],
          role: profile?.role || 'user',
          created_at: profile?.created_at
        }
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async signOut(): Promise<void> {
    await supabase.auth.signOut();
  }

  async getCurrentUser(): Promise<User | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    
    const { data: profile } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();
    
    return profile ? {
      id: user.id,
      email: user.email!,
      username: profile.username,
      role: profile.role,
      created_at: profile.created_at
    } : null;
  }

  async hasAdmin(): Promise<boolean> {
    const { data } = await supabase.rpc('has_admin');
    return data || false;
  }

  async getAllUsers(): Promise<User[]> {
    const { data } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: true });
    
    return data || [];
  }

  async promoteToAdmin(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.rpc('promote_to_admin', { user_id: userId });
      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

export type { User } from './supabase';

export default new AuthService();