// src/pages/UsersPage.tsx
import { useState, useEffect } from 'react';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonSpinner,
  IonToast,
  IonAlert,
  IonButtons,
  IonBackButton,
} from '@ionic/react';
import { supabase } from '../services/supabase';
import './UsersPage.css';

interface User {
  id: string;
  user_email: string;
  username: string;
  user_firstname: string;
  user_lastname: string;
  role: 'admin' | 'user';
  created_at: string;
  last_login?: string;
}

const emptyForm = {
  username: '',
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const UsersPage: React.FC<{ user?: any }> = ({ user: currentUser }) => {
  const [users, setUsers]                       = useState<User[]>([]);
  const [isLoading, setIsLoading]               = useState(true);
  const [showToast, setShowToast]               = useState(false);
  const [toastMessage, setToastMessage]         = useState('');
  const [currentUserRole, setCurrentUserRole]   = useState<string | null>(null);
  const [currentUserId, setCurrentUserId]       = useState<string | null>(null);

  // Modal
  const [showModal, setShowModal]               = useState(false);
  const [form, setForm]                         = useState(emptyForm);
  const [formError, setFormError]               = useState('');
  const [isRegistering, setIsRegistering]       = useState(false);
  const [showConfirm, setShowConfirm]           = useState(false);
  const [registeredEmail, setRegisteredEmail]   = useState('');

  useEffect(() => {
    checkCurrentUser();
    loadUsers();
  }, []);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (showModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [showModal]);

  const checkCurrentUser = async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (authUser) {
      const { data: profile } = await supabase
        .from('users')
        .select('role, id')
        .eq('user_email', authUser.email)
        .single();
      setCurrentUserRole(profile?.role || null);
      setCurrentUserId(profile?.id || null);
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
      toast('Failed to load users');
    }
    setIsLoading(false);
  };

  const toast = (msg: string) => {
    setToastMessage(msg);
    setShowToast(true);
  };

  const setField = (field: keyof typeof emptyForm) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm(prev => ({ ...prev, [field]: e.target.value }));

  const openModal = () => {
    setForm(emptyForm);
    setFormError('');
    setShowModal(true);
  };

  const closeModal = () => setShowModal(false);

  const handleRegister = async () => {
    setFormError('');

    if (!form.username || !form.firstName || !form.email || !form.password || !form.confirmPassword) {
      setFormError('All required fields must be filled in.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }

    setIsRegistering(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            username: form.username,
            first_name: form.firstName,
            last_name: form.lastName || '',
            role: 'admin',
          },
        },
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('User creation failed.');

      // Retry setting role
      let retries = 0;
      let userUpdated = false;

      while (retries < 10 && !userUpdated) {
        await new Promise(resolve => setTimeout(resolve, 1000));

        const { error: updateError } = await supabase
          .from('users')
          .update({
            role: 'admin',
            username: form.username,
            user_firstname: form.firstName,
            user_lastname: form.lastName || null,
          })
          .eq('id', authData.user.id);

        if (!updateError) userUpdated = true;
        retries++;
      }

      // Log action
      if (currentUserId) {
        await supabase.from('user_activity_logs').insert({
          user_id: currentUserId,
          action: 'REGISTER_ADMIN',
          status: 'SUCCESS',
          details: {
            registered_email: form.email,
            registered_username: form.username,
          },
        });
      }

      setRegisteredEmail(form.email);
      closeModal();
      setShowConfirm(true);
      loadUsers();

    } catch (err: any) {
      if (err.status === 429) {
        setFormError('Too many attempts. Please wait a moment and try again.');
      } else if (err.message?.includes('already registered')) {
        setFormError('An account with this email already exists.');
      } else {
        setFormError(err.message || 'Registration failed.');
      }
    } finally {
      setIsRegistering(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  };

  const getDisplayName = (u: User) =>
    u.user_firstname
      ? u.user_lastname ? `${u.user_firstname} ${u.user_lastname}` : u.user_firstname
      : u.username;

  const getInitials = (u: User) => {
    if (u.user_firstname) {
      return (u.user_firstname.charAt(0) + (u.user_lastname?.charAt(0) || '')).toUpperCase();
    }
    return u.username.charAt(0).toUpperCase();
  };

  const adminCount = users.filter(u => u.role === 'admin').length;

  if (isLoading) {
    return (
      <IonPage>
        <IonHeader className="up-header">
          <IonToolbar className="up-toolbar">
            <IonButtons slot="start">
              <IonBackButton defaultHref="/dashboard" className="up-back-btn" />
            </IonButtons>
            <IonTitle className="up-title-slot">
              <span className="up-wordmark">Users</span>
            </IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent className="up-content">
          <div className="up-loading">
            <IonSpinner name="lines" className="up-spinner" />
            <p className="up-loading-text">Loading</p>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonHeader className="up-header">
        <IonToolbar className="up-toolbar">
          <IonButtons slot="start">
            <IonBackButton defaultHref="/dashboard" className="up-back-btn" />
          </IonButtons>
          <IonTitle className="up-title-slot">
            <span className="up-wordmark">Users</span>
          </IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="up-content">
        <div className="up-page">

          {/* Hero */}
          <div className="up-hero">
            <div>
              <h1 className="up-hero-title">All users</h1>
              <p className="up-hero-meta">
                {users.length} total &nbsp;&middot;&nbsp; {adminCount} admin{adminCount !== 1 ? 's' : ''}
              </p>
            </div>
            {currentUserRole === 'admin' && (
              <button className="up-register-btn" onClick={openModal}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Register admin
              </button>
            )}
          </div>

          {/* Column headers */}
          <div className="up-table-head">
            <span className="up-th">User</span>
            <span className="up-th">Joined</span>
            <span className="up-th up-th--r">Role</span>
          </div>

          {/* Rows */}
          <div className="up-table-body">
            {users.length > 0 ? users.map(u => (
              <div key={u.id} className="up-row">
                <div className="up-cell up-cell--user">
                  <div className={`up-avatar ${u.role === 'admin' ? 'up-avatar--admin' : ''}`}>
                    {getInitials(u)}
                  </div>
                  <div className="up-user-info">
                    <span className="up-display-name">{getDisplayName(u)}</span>
                    <span className="up-username">@{u.username}</span>
                    <span className="up-email">{u.user_email}</span>
                  </div>
                </div>

                <div className="up-cell up-cell--joined">
                  <span className="up-date">{formatDate(u.created_at)}</span>
                  {u.last_login && (
                    <span className="up-last-login">Login {formatDate(u.last_login)}</span>
                  )}
                </div>

                <div className="up-cell up-cell--role">
                  <span className={`up-role-pill ${u.role === 'admin' ? 'up-role-pill--admin' : 'up-role-pill--user'}`}>
                    {u.role}
                  </span>
                </div>
              </div>
            )) : (
              <div className="up-empty">
                <span className="up-empty-text">No users found</span>
              </div>
            )}
          </div>
        </div>

        {/* ── Plain CSS Modal — no IonModal to avoid overlap ── */}
        {showModal && (
          <div className="up-overlay" onClick={e => { if (e.target === e.currentTarget) closeModal(); }}>
            <div className="up-sheet">

              {/* Sheet header */}
              <div className="up-sheet-header">
                <span className="up-wordmark">Register admin</span>
                <button className="up-sheet-close" onClick={closeModal}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              {/* Sheet body */}
              <div className="up-sheet-body">
                <p className="up-sheet-desc">
                  Create a new admin account. They will need to verify their email before logging in.
                </p>

                <div className="up-field">
                  <label className="up-label">Username <span className="up-req">*</span></label>
                  <input className="up-input" type="text"
                    value={form.username} onChange={setField('username')}
                    placeholder="e.g. jsmith" disabled={isRegistering} />
                </div>

                <div className="up-field-row">
                  <div className="up-field">
                    <label className="up-label">First name <span className="up-req">*</span></label>
                    <input className="up-input" type="text"
                      value={form.firstName} onChange={setField('firstName')}
                      placeholder="First name" disabled={isRegistering} />
                  </div>
                  <div className="up-field">
                    <label className="up-label">Last name</label>
                    <input className="up-input" type="text"
                      value={form.lastName} onChange={setField('lastName')}
                      placeholder="Last name" disabled={isRegistering} />
                  </div>
                </div>

                <div className="up-field">
                  <label className="up-label">Email address <span className="up-req">*</span></label>
                  <input className="up-input" type="email"
                    value={form.email} onChange={setField('email')}
                    placeholder="admin@example.com" disabled={isRegistering} />
                </div>

                <div className="up-field-row">
                  <div className="up-field">
                    <label className="up-label">Password <span className="up-req">*</span></label>
                    <input className="up-input" type="password"
                      value={form.password} onChange={setField('password')}
                      placeholder="Min. 6 characters" disabled={isRegistering} />
                  </div>
                  <div className="up-field">
                    <label className="up-label">Confirm password <span className="up-req">*</span></label>
                    <input className="up-input" type="password"
                      value={form.confirmPassword} onChange={setField('confirmPassword')}
                      placeholder="Repeat password" disabled={isRegistering}
                      onKeyDown={e => e.key === 'Enter' && handleRegister()} />
                  </div>
                </div>

                {formError && (
                  <div className="up-form-error">{formError}</div>
                )}

                <button
                  className="up-submit-btn"
                  onClick={handleRegister}
                  disabled={isRegistering}
                >
                  {isRegistering
                    ? <IonSpinner name="lines" style={{ width: 18, height: 18 }} />
                    : 'Create admin account'}
                </button>
              </div>
            </div>
          </div>
        )}

        <IonAlert
          isOpen={showConfirm}
          onDidDismiss={() => setShowConfirm(false)}
          header="Account created"
          message={`Admin account for ${registeredEmail} was created. They must verify their email before logging in.`}
          buttons={[{ text: 'Done', role: 'cancel' }]}
        />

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