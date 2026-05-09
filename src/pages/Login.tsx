// src/pages/Login.tsx
import { useState } from 'react';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonText,
  IonSpinner
} from '@ionic/react';
import { useHistory } from 'react-router-dom';
import AuthService from '../services/AuthService';
import './Login.css';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const history = useHistory();

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Email and password are required');
      return;
    }

    setIsLoading(true);
    setError('');

    const result = await AuthService.signIn(email, password);
    
    if (result.success) {
      history.push('/dashboard');
    } else {
      setError(result.error || 'Login failed');
    }
    
    setIsLoading(false);
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar className="login-toolbar">
          <IonTitle>PROJECT HI AID</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="login-content">
        <div className="login-container">
          {/* Header */}
          <div className="login-header">
            <h1 className="login-title">WELCOME BACK</h1>
            <div className="title-underline"></div>
            <p className="login-subtitle">ADMIN LOGIN</p>
          </div>

          {/* Login Card */}
          <div className="login-card">
            <div className="card-inner">
              <h2 className="card-title">Sign In</h2>
              <p className="card-description">
                Enter your credentials to access the admin dashboard.
              </p>

              {/* Email Input */}
              <div className="input-group">
                <label className="input-label">EMAIL ADDRESS</label>
                <input
                  type="email"
                  className="fancy-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                />
              </div>

              {/* Password Input */}
              <div className="input-group">
                <label className="input-label">PASSWORD</label>
                <input
                  type="password"
                  className="fancy-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                />
              </div>

              {error && (
                <div className="error-message">
                  <span>{error}</span>
                </div>
              )}

              {/* Login Button */}
              <button
                className="login-button"
                onClick={handleLogin}
                disabled={isLoading}
              >
                {isLoading ? <IonSpinner name="crescent" /> : 'LOGIN'}
              </button>

              <div className="card-footer">
                <p>SECURE ADMIN ACCESS • PROJECT HI AID</p>
              </div>
            </div>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Login;