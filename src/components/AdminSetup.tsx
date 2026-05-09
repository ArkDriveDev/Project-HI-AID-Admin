// src/components/AdminSetup.tsx
import { useState, useEffect } from 'react';
import {
  IonContent,
  IonPage,
  IonSpinner,
  IonAlert
} from '@ionic/react';
import AuthService from '../services/AuthService';
import './AdminSetup.css';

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
      setSuccessMessage(result.notification || 'Admin account created successfully');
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
        <IonContent className="admin-loading">
          <IonSpinner name="crescent" />
          <p>Checking admin status...</p>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonContent className="admin-setup-content" scroll={false}>
        <div className="admin-setup-container">
          {/* Header */}
          <div className="setup-header">
            <h1 className="setup-title">PROJECT HI AID</h1>
            <div className="title-underline"></div>
            <p className="setup-subtitle">ADMIN SETUP</p>
          </div>

          {/* Card */}
          <div className="setup-card">
            <div className="card-inner">
              <h2 className="card-title">Welcome</h2>
              <p className="card-description">
                No admin user found. Create your administrator account.
              </p>

              {/* Username */}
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

              {/* Email */}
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

              {/* Password */}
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

              {/* Confirm Password */}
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

              {/* Button */}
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
          onDidDismiss={() => setShowSuccess(false)}
          header="SUCCESS"
          message={successMessage}
          buttons={['OK']}
        />
      </IonContent>
    </IonPage>
  );
};

export default AdminSetup;