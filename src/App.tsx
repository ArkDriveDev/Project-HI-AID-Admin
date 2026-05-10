import { IonApp, IonRouterOutlet } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Route, Switch, Redirect } from 'react-router-dom';

import AdminSetup from './components/AdminSetup';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import UsersPage from './pages/UsersPage';

import '@ionic/react/css/core.css';

const App: React.FC = () => {
  return (
    <IonApp>
      <IonReactRouter>
        <IonRouterOutlet>
          <Switch>
            <Route path="/setup" component={AdminSetup} exact />
            <Route path="/login" component={Login} exact />
            <Route path="/dashboard" component={Dashboard} exact />
            <ProtectedRoute path="/users" component={UsersPage} exact requiredRole="admin" />
            <Route path="/" exact render={() => <Redirect to="/setup" />} />
          </Switch>
        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  );
};

export default App;