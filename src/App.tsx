// src/App.tsx
import { IonApp, IonRouterOutlet } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Route, Switch,Redirect} from 'react-router-dom';
import { useState, useEffect } from 'react';

import AdminSetup from './components/AdminSetup';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import UsersPage from './pages/UsersPage';

import AuthService from './services/AuthService';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

const App: React.FC = () => {
  const [isSetupComplete, setIsSetupComplete] = useState(false);
  const [hasAdmin, setHasAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    checkAdminExists();
  }, []);

  const checkAdminExists = async () => {
    const hasAdminUser = await AuthService.hasAdmin();
    setHasAdmin(hasAdminUser);
    setIsSetupComplete(hasAdminUser);
  };

  const handleSetupComplete = () => {
    setIsSetupComplete(true);
  };

  // Still checking
  if (hasAdmin === null) {
    return (
      <IonApp>
        <div className="ion-padding ion-text-center">
          <p>Loading...</p>
        </div>
      </IonApp>
    );
  }

  // No admin exists - show setup screen
  if (!isSetupComplete) {
    return (
      <IonApp>
        <AdminSetup onSetupComplete={handleSetupComplete} />
      </IonApp>
    );
  }

  // Normal app with routes
  return (
    <IonApp>
      <IonReactRouter>
        <IonRouterOutlet>
          <Switch>
            <Route path="/login" component={Login} exact />
            <ProtectedRoute path="/dashboard" component={Dashboard} exact requiredRole="admin" />
            <ProtectedRoute path="/users" component={UsersPage} exact requiredRole="admin" />
            <Route path="/" exact render={() => <Redirect to="/dashboard" />} />
          </Switch>
        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  );
};

export default App;