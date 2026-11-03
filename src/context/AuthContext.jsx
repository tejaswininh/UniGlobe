
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
} from 'react';
import { supabase } from '../supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadUser = async (sessionUser) => {
      if (!sessionUser) {
        if (mounted) setUser(null);
        return;
      }

      let profile = null;

      try {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', sessionUser.id)
          .maybeSingle();

        profile = data;
      } catch (error) {
        console.error('Could not load profile:', error.message);
      }

      if (!mounted) return;

      setUser({
        id: sessionUser.id,
        email: sessionUser.email,
        fullName:
          profile?.full_name ||
          sessionUser.user_metadata?.full_name ||
          sessionUser.email?.split('@')[0] ||
          'Student',
        phoneNumber:
          profile?.phone_number ||
          sessionUser.user_metadata?.phone_number ||
          '',
        role: profile?.role || 'student',
        avatar:
          profile?.avatar_url ||
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      });
    };

    async function initializeAuth() {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        await loadUser(data.session?.user ?? null);
      } catch (error) {
        console.error('Unable to restore session:', error.message);
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => {
        if (mounted) {
          loadUser(session?.user ?? null);
        }
      }, 0);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email, password) => {
    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (error) {
        return {
          success: false,
          message: error.message,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Unable to sign in. Please try again.',
      };
    }
  };

  const signUp = async (
    email,
    password,
    fullName,
    phoneNumber,
    requestedRole = 'student'
  ) => {
    try {
      // Public registration is restricted to student accounts.
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone_number: phoneNumber.trim(),
          },
        },
      });

      if (error) {
        return {
          success: false,
          message: error.message,
        };
      }

      if (data.user && data.session) {
        return {
          success: true,
          data,
        };
      }

      return {
        success: true,
        data,
        needsEmailConfirmation: true,
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Unable to create your account.',
      };
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        return {
          success: false,
          message: error.message,
        };
      }

      setUser(null);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Unable to sign out.',
      };
    }
  };

  const value = {
    user,
    role: user?.role || null,
    loading,
    signIn,
    signUp,
    signOut,
    isAuthenticated: Boolean(user),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}
