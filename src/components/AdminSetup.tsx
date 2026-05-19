// src/pages/AdminSetup.tsx
import { useState, useEffect } from 'react';
import {
  IonContent,
  IonPage,
  IonButton,
  IonSpinner,
  IonAlert
} from '@ionic/react';
import { supabase } from '../services/supabase';
import './AdminSetup.css';

const AdminSetup: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [hasUser, setHasUser] = useState<boolean | null>(null);

  useEffect(() => {
    checkExistingUsers();
  }, []);

  const checkExistingUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id')
        .limit(1);
      
      if (data && data.length > 0) {
        window.location.href = '/login';
        return;
      }
      setHasUser(false);
    } catch (error) {
      console.error('Error checking users:', error);
      setHasUser(false);
    }
  };

  const handleSetup = async () => {
    if (!email || !password || !username || !firstName) {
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

    try {
      // Sign up with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: username,
            first_name: firstName,
            last_name: lastName || '',
            role: 'admin' // Set role directly in metadata
          }
        }
      });

      if (authError) throw authError;

      if (authData.user) {
        // Retry logic for setting admin role
        let retries = 0;
        let userUpdated = false;
        
        while (retries < 10 && !userUpdated) {
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          const { error: updateError } = await supabase
            .from('users')
            .update({ role: 'admin' })
            .eq('id', authData.user.id);
          
          if (!updateError) {
            userUpdated = true;
            break;
          }
          retries++;
        }
        
        if (!userUpdated) {
          console.warn('Could not update role, but user was created');
        }
      }

      setSuccessMessage('✅ Admin account created! Please check your email to verify your account before logging in.');
      setShowSuccess(true);
      
    } catch (err: any) {
      console.error('Setup error:', err);
      if (err.status === 429) {
        setError('Too many signup attempts. Please wait a minute and try again.');
      } else {
        setError(err.message || 'Setup failed');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (hasUser === true) {
    return null;
  }

  if (hasUser === null) {
    return (
      <IonPage>
        <IonContent className="admin-loading">
          <IonSpinner name="crescent" />
          <p>Checking admin status...</p>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonContent className="admin-setup-content">
        <div className="admin-setup-container">
          <div className="setup-header">
            <h1 className="setup-title">PROJECT HI AID</h1>
            <div className="title-underline"></div>
            <p className="setup-subtitle">ADMIN SETUP</p>
          </div>

          <div className="setup-card">
            <div className="card-inner">
              <h2 className="card-title">Welcome</h2>
              <p className="card-description">
                No admin user found. Create your administrator account.
              </p>

              <div className="input-group">
                <label className="input-label">USERNAME</label>
                <input
                  type="text"
                  className="fancy-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  disabled={isLoading}
                />
              </div>

              <div className="input-group">
                <label className="input-label">FIRST NAME</label>
                <input
                  type="text"
                  className="fancy-input"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Enter your first name"
                  disabled={isLoading}
                />
              </div>

              <div className="input-group">
                <label className="input-label">LAST NAME</label>
                <input
                  type="text"
                  className="fancy-input"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Enter your last name (optional)"
                  disabled={isLoading}
                />
              </div>

              <div className="input-group">
                <label className="input-label">EMAIL ADDRESS</label>
                <input
                  type="email"
                  className="fancy-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  disabled={isLoading}
                />
              </div>

              <div className="input-group">
                <label className="input-label">PASSWORD</label>
                <input
                  type="password"
                  className="fancy-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password (min. 6 characters)"
                  disabled={isLoading}
                />
              </div>

              <div className="input-group">
                <label className="input-label">CONFIRM PASSWORD</label>
                <input
                  type="password"
                  className="fancy-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  disabled={isLoading}
                />
              </div>

              {error && (
                <div className="error-message">
                  <span>{error}</span>
                </div>
              )}

              <button
                className="setup-button"
                onClick={handleSetup}
                disabled={isLoading}
              >
                {isLoading ? <IonSpinner name="crescent" /> : 'CREATE ADMIN ACCOUNT'}
              </button>

              <div className="card-footer">
                <p>SECURE ADMIN SETUP • PROJECT HI AID</p>
              </div>
            </div>
          </div>
        </div>

        <IonAlert
          isOpen={showSuccess}
          onDidDismiss={() => {
            setShowSuccess(false);
            window.location.href = '/login';
          }}
          header="SUCCESS"
          message={successMessage}
          buttons={[{
            text: 'Go to Login',
            handler: () => {
              window.location.href = '/login';
            }
          }]}
        />
      </IonContent>
    </IonPage>
  );
};

export default AdminSetup;