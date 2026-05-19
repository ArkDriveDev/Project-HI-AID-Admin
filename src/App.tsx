// src/App.tsx
import { Route, Redirect } from 'react-router-dom';
import { IonApp, IonRouterOutlet, IonSplitPane } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import UsersPage from './pages/UsersPage';
import ActivityLogs from './pages/ActivityLogs';
import AdminStats from './pages/AdminStats';
import ProtectedRoute from './components/ProtectedRoute';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';
import AdminSetup from './components/AdminSetup';

const App: React.FC = () => (
  <IonApp>
    <IonReactRouter>
      <IonRouterOutlet>
        <Route exact path="/login" component={Login} />
        <Route exact path="/setup" component={AdminSetup} />
        <ProtectedRoute exact path="/dashboard" component={Dashboard} requiredRole="admin" />
        <ProtectedRoute exact path="/users" component={UsersPage} requiredRole="admin" />
        <ProtectedRoute exact path="/activity-logs" component={ActivityLogs} requiredRole="admin" />
        <ProtectedRoute exact path="/hologram-analytics" component={AdminStats} requiredRole="admin" />
        <Route exact path="/">
          <Redirect to="/login" />
        </Route>
      </IonRouterOutlet>
    </IonReactRouter>
  </IonApp>
);

export default App;