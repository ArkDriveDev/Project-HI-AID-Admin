// src/components/ProtectedRoute.tsx
import { useEffect, useState } from 'react';
import { Route, Redirect } from 'react-router-dom';
import { IonSpinner } from '@ionic/react';
import AuthService, { User } from '../services/AuthService';

interface ProtectedRouteProps {
  path: string;
  component: React.ComponentType<any>;
  exact?: boolean;
  requiredRole?: 'admin' | 'user';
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
    const currentUser = await AuthService.getCurrentUser();
    setUser(currentUser);
    setLoading(false);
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

  // Not logged in
  if (!user) {
    return <Route path={path} exact={exact} render={() => <Redirect to="/login" />} />;
  }

  // Role check
  if (requiredRole && user.role !== requiredRole) {
    return <Route path={path} exact={exact} render={() => <Redirect to="/dashboard" />} />;
  }

  // Authorized
  return <Route path={path} exact={exact} render={(props) => <Component {...props} user={user} />} />;
};

export default ProtectedRoute;