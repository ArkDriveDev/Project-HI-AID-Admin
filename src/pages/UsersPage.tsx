// src/pages/UsersPage.tsx
import { useState, useEffect } from 'react';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
  IonButton,
  IonToast
} from '@ionic/react';
import AuthService, { User } from '../services/AuthService';

const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    const allUsers = await AuthService.getAllUsers();
    setUsers(allUsers);
  };

  const promoteToAdmin = async (userId: string, username: string) => {
    const result = await AuthService.promoteToAdmin(userId);
    if (result.success) {
      setToastMessage(`${username} is now an admin!`);
      setShowToast(true);
      loadUsers();
    } else {
      setToastMessage(result.error || 'Failed to promote user');
      setShowToast(true);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Manage Users</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonList>
          {users.map((user) => (
            <IonItem key={user.id}>
              <IonLabel>
                <h2>{user.username}</h2>
                <p>{user.email}</p>
                <p>Joined: {new Date(user.created_at).toLocaleDateString()}</p>
              </IonLabel>
              <IonBadge color={user.role === 'admin' ? 'primary' : 'medium'}>
                {user.role}
              </IonBadge>
              {user.role !== 'admin' && (
                <IonButton
                  fill="outline"
                  size="small"
                  onClick={() => promoteToAdmin(user.id, user.username)}
                >
                  Promote to Admin
                </IonButton>
              )}
            </IonItem>
          ))}
        </IonList>

        <IonToast
          isOpen={showToast}
          onDidDismiss={() => setShowToast(false)}
          message={toastMessage}
          duration={3000}
        />
      </IonContent>
    </IonPage>
  );
};

export default UsersPage;