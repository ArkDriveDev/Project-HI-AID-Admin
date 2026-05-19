// src/pages/Login.tsx
import { useState, useEffect } from 'react';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonSpinner
} from '@ionic/react';
import { useHistory } from 'react-router-dom';
import { supabase } from '../services/supabase';
import './Login.css';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const history = useHistory();

  useEffect(() => {
    checkSetupAndSession();
  }, []);

  const checkSetupAndSession = async () => {
    // Check if any users exist
    const { data: users } = await supabase
      .from('users')
      .select('id')
      .limit(1);
    
    // If no users at all, redirect to setup
    if (!users || users.length === 0) {
      history.replace('/setup');
      return;
    }

    // Check current session
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const { data: userData } = await supabase
        .from('users')
        .select('role')
        .eq('user_email', session.user.email)
        .single();
      
      if (userData?.role === 'admin') {
        await logActivity(session.user.id, 'AUTO_LOGIN', 'SUCCESS');
        history.push('/dashboard');
      }
    }
    
    setCheckingAdmin(false);
  };

  const logActivity = async (userId: string, action: string, status: string) => {
    await supabase.from('user_activity_logs').insert({
      user_id: userId,
      action: action,
      status: status,
      details: { timestamp: new Date().toISOString() }
    });
  };

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Email and password are required');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (signInError) throw signInError;

      if (data.user) {
        // Check if user is admin using user_email column
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('role')
          .eq('user_email', email)
          .single();

        if (userError || userData?.role !== 'admin') {
          await supabase.auth.signOut();
          setError('Access denied. Admin privileges required.');
          setIsLoading(false);
          return;
        }

        // Log successful login
        await logActivity(data.user.id, 'LOGIN', 'SUCCESS');

        // Update last login
        await supabase
          .from('users')
          .update({ last_login: new Date().toISOString() })
          .eq('user_email', email);

        history.push('/dashboard');
      }
      
    } catch (err: any) {
      console.error('Login error:', err);
      if (err.message.includes('Email not confirmed')) {
        setError('Please verify your email before logging in. Check your inbox.');
      } else if (err.message.includes('Invalid login credentials')) {
        setError('Invalid email or password.');
      } else {
        setError(err.message || 'Login failed');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (checkingAdmin) {
    return (
      <IonPage>
        <IonContent className="login-content">
          <div className="login-container">
            <IonSpinner name="crescent" />
            <p>Loading...</p>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar className="login-toolbar">
          <IonTitle>PROJECT HI AID</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="login-content">
        <div className="login-container">
          <div className="login-header">
            <h1 className="login-title">WELCOME BACK</h1>
            <div className="title-underline"></div>
            <p className="login-subtitle">ADMIN LOGIN</p>
          </div>

          <div className="login-card">
            <div className="card-inner">
              <h2 className="card-title">Sign In</h2>
              <p className="card-description">
                Enter your credentials to access the admin dashboard.
              </p>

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