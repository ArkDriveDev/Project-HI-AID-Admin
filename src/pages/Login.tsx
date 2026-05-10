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
    checkExistingAdmin();
    checkCurrentSession();
  }, []);

  const checkCurrentSession = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const { data: userData } = await supabase
        .from('users')
        .select('role')
        .eq('user_email', session.user.email)
        .single();
      
      if (userData?.role === 'admin') {
        history.push('/dashboard');
      }
    }
  };

 // In Login.tsx, update checkExistingAdmin function:

const checkExistingAdmin = async () => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id')
      .eq('role', 'admin')
      .limit(1);
    
    // Only redirect to setup if absolutely no users exist AND no admin
    if ((!data || data.length === 0)) {
      // Also check if any user exists at all
      const { data: anyUser } = await supabase
        .from('users')
        .select('id')
        .limit(1);
      
      if (!anyUser || anyUser.length === 0) {
        history.replace('/setup');
        return;
      }
    }
  } catch (error) {
    console.error('Error checking admin:', error);
  } finally {
    setCheckingAdmin(false);
  }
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
        // Check if user is admin
        const { data: userData } = await supabase
          .from('users')
          .select('role')
          .eq('user_email', email)
          .single();

        if (userData?.role !== 'admin') {
          await supabase.auth.signOut();
          setError('Access denied. Admin privileges required.');
          setIsLoading(false);
          return;
        }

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