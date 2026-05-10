import { useEffect, useState } from 'react';
import { Route, Redirect } from 'react-router-dom';
import { IonSpinner } from '@ionic/react';
import { supabase } from '../services/supabase';

interface ProtectedRouteProps {
  path: string;
  component: React.ComponentType<any>;
  exact?: boolean;
  requiredRole?: 'admin' | 'user';
}

interface User {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'user';
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  path,
  component: Component,
  exact,
  requiredRole
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    setLoading(true);
    
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      
      if (authUser) {
        // Use user_email column, not email
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('user_email', authUser.email)
          .single();
        
        if (profile) {
          setUser({
            id: profile.id,
            email: profile.user_email,
            username: profile.username,
            first_name: profile.user_firstname,
            last_name: profile.user_lastname || '',
            role: profile.role
          });
        }
      }
    } catch (error) {
      console.error('Auth check error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Route
        path={path}
        exact={exact}
        render={() => (
          <div className="ion-padding ion-text-center">
            <IonSpinner name="crescent" />
            <p>Loading...</p>
          </div>
        )}
      />
    );
  }

  if (!user) {
    return <Route path={path} exact={exact} render={() => <Redirect to="/login" />} />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Route path={path} exact={exact} render={() => <Redirect to="/dashboard" />} />;
  }

  return <Route path={path} exact={exact} render={(props) => <Component {...props} user={user} />} />;
};

export default ProtectedRoute;