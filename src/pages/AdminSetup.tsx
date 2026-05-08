// src/components/AdminSetup.tsx
import { useState, useEffect } from 'react';
import {
  IonContent,
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonItem,
  IonLabel,
  IonInput,
  IonButton,
  IonText,
  IonSpinner,
  IonAlert
} from '@ionic/react';
import AuthService from '../services/AuthService';

interface AdminSetupProps {
  onSetupComplete: () => void;
}

const AdminSetup: React.FC<AdminSetupProps> = ({ onSetupComplete }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [hasAdmin, setHasAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    checkAdminStatus();
  }, []);

  const checkAdminStatus = async () => {
    const hasAdminUser = await AuthService.hasAdmin();
    setHasAdmin(hasAdminUser);
    if (hasAdminUser) {
      onSetupComplete();
    }
  };

  const handleSetup = async () => {
    if (!email || !password || !username) {
      setError('All fields are required');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setIsLoading(true);
    setError('');

    const result = await AuthService.signUp(email, password, username);
    
    if (result.success) {
      setSuccessMessage(result.notification || '✅ Admin account created successfully!');
      setShowSuccess(true);
      setTimeout(() => {
        onSetupComplete();
      }, 3000);
    } else {
      setError(result.error || 'Setup failed');
    }
    
    setIsLoading(false);
  };

  if (hasAdmin === null) {
    return (
      <IonPage>
        <IonContent className="ion-padding ion-text-center">
          <IonSpinner name="crescent" />
          <p>Checking admin status...</p>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>✨ First Admin Setup ✨</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h2>Welcome! 👋</h2>
          <p>No admin user found. Let's create your admin account!</p>
          <p><small>You will be the first administrator of this system.</small></p>
        </div>

        <IonItem>
          <IonLabel position="stacked">Username</IonLabel>
          <IonInput
            value={username}
            onIonInput={(e) => setUsername(e.detail.value || '')}
            placeholder="e.g., admin_john"
            disabled={isLoading}
          />
        </IonItem>

        <IonItem>
          <IonLabel position="stacked">Email</IonLabel>
          <IonInput
            type="email"
            value={email}
            onIonInput={(e) => setEmail(e.detail.value || '')}
            placeholder="admin@example.com"
            disabled={isLoading}
          />
        </IonItem>

        <IonItem>
          <IonLabel position="stacked">Password</IonLabel>
          <IonInput
            type="password"
            value={password}
            onIonInput={(e) => setPassword(e.detail.value || '')}
            placeholder="At least 6 characters"
            disabled={isLoading}
          />
        </IonItem>

        <IonItem>
          <IonLabel position="stacked">Confirm Password</IonLabel>
          <IonInput
            type="password"
            value={confirmPassword}
            onIonInput={(e) => setConfirmPassword(e.detail.value || '')}
            placeholder="Confirm your password"
            disabled={isLoading}
          />
        </IonItem>

        {error && (
          <IonText color="danger">
            <p className="ion-padding-start">{error}</p>
          </IonText>
        )}

        <IonButton
          expand="block"
          onClick={handleSetup}
          disabled={isLoading}
          className="ion-margin-top"
        >
          {isLoading ? <IonSpinner name="crescent" /> : 'Create Admin Account'}
        </IonButton>

        <IonAlert
          isOpen={showSuccess}
          onDidDismiss={() => setShowSuccess(false)}
          header="✅ Admin Account Created!"
          message={successMessage}
          buttons={['OK']}
        />
      </IonContent>
    </IonPage>
  );
};

export default AdminSetup;