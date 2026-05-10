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
  IonToast,
  IonSpinner
} from '@ionic/react';
import { supabase } from '../services/supabase';
import './UserPage.css';

interface User {
  id: string;
  email: string;
  username: string;
  display_name: string;
  role: 'admin' | 'user';
  created_at: string;
  last_login?: string;
}

const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);

  useEffect(() => {
    checkCurrentUser();
    loadUsers();
  }, []);

  const checkCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from('users')
        .select('role')
        .eq('email', user.email)
        .single();
      setCurrentUserRole(profile?.role || null);
    }
  };

  const loadUsers = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: true });
    
    if (!error && data) {
      setUsers(data);
    } else {
      console.error('Error loading users:', error);
      setToastMessage('Failed to load users');
      setShowToast(true);
    }
    setIsLoading(false);
  };

  const promoteToAdmin = async (userId: string, username: string) => {
    // Check if current user is admin
    if (currentUserRole !== 'admin') {
      setToastMessage('Only admins can promote users');
      setShowToast(true);
      return;
    }

    const { error } = await supabase
      .from('users')
      .update({ role: 'admin' })
      .eq('id', userId);

    if (error) {
      setToastMessage(error.message || 'Failed to promote user');
      setShowToast(true);
    } else {
      setToastMessage(`${username} is now an admin!`);
      setShowToast(true);
      loadUsers(); // Refresh the list
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString();
  };

  if (isLoading) {
    return (
      <IonPage>
        <IonHeader>
          <IonToolbar>
            <IonTitle>Manage Users</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent className="ion-padding ion-text-center">
          <IonSpinner name="crescent" />
          <p>Loading users...</p>
        </IonContent>
      </IonPage>
    );
  }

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
                <h2>
                  {user.display_name || user.username}
                  {user.role === 'admin' && <span className="admin-badge"> 👑</span>}
                </h2>
                <p>@{user.username}</p>
                <p className="user-email">{user.email}</p>
                <p className="user-meta">Joined: {formatDate(user.created_at)}</p>
              </IonLabel>
              <div className="user-actions">
                <IonBadge color={user.role === 'admin' ? 'primary' : 'medium'}>
                  {user.role}
                </IonBadge>
                {user.role !== 'admin' && currentUserRole === 'admin' && (
                  <IonButton
                    fill="outline"
                    size="small"
                    onClick={() => promoteToAdmin(user.id, user.username)}
                    className="promote-button"
                  >
                    Promote to Admin
                  </IonButton>
                )}
              </div>
            </IonItem>
          ))}
        </IonList>

        {users.length === 0 && (
          <div className="no-users">
            <p>No users found.</p>
          </div>
        )}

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