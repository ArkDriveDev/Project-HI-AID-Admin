// src/pages/Dashboard.tsx
import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonText } from '@ionic/react';
import { useHistory } from 'react-router-dom';
import AuthService from '../services/AuthService';

interface DashboardProps {
  user: any;
}

const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const history = useHistory();

  const handleLogout = async () => {
    await AuthService.signOut();
    history.push('/login');
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Admin Dashboard</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <h2>Welcome, {user.username}! 👋</h2>
        <IonText>
          <p>You are logged in as an <strong>Admin</strong>.</p>
        </IonText>
        
        <IonButton expand="block" routerLink="/users">
          Manage Users
        </IonButton>
        
        <IonButton expand="block" color="danger" onClick={handleLogout}>
          Logout
        </IonButton>
      </IonContent>
    </IonPage>
  );
};

export default Dashboard;