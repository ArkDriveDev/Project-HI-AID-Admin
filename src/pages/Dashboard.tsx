// src/pages/Dashboard.tsx
import { useState, useEffect } from 'react';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonSpinner,
  IonButtons,
  IonMenuButton,
  IonRefresher,
  IonRefresherContent,
} from '@ionic/react';
import { useHistory } from 'react-router-dom';
import {
  peopleOutline,
  logOutOutline,
  timeOutline,
  checkmarkCircleOutline,
  arrowForwardOutline,
  personAddOutline,
  pulseOutline,
  shieldOutline,
  happyOutline,
} from 'ionicons/icons';
import { supabase } from '../services/supabase';
import './Dashboard.css';

interface DashboardStats {
  totalUsers: number;
  totalAdmins: number;
  activeToday: number;
  totalLogins: number;
  newThisWeek: number;
  systemHealth: number;
}

interface RecentActivity {
  id: string;
  action: string;
  user_email: string;
  username: string;
  created_at: string;
}

const Dashboard: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalAdmins: 0,
    activeToday: 0,
    totalLogins: 0,
    newThisWeek: 0,
    systemHealth: 98,
  });
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [greeting, setGreeting] = useState('');
  const history = useHistory();

  useEffect(() => {
    loadDashboardData();
    setTimeBasedGreeting();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) history.push('/login');
    });

    return () => subscription?.unsubscribe();
  }, []);

  const setTimeBasedGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  };

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (authUser) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('user_email', authUser.email)
          .single();
        setUser(profile);
        await loadStatistics();
        await loadRecentActivities();
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadStatistics = async () => {
    try {
      const { count: totalUsers } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      const { count: totalAdmins } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'admin');

      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const { count: newThisWeek } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', weekAgo.toISOString());

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const { data: todayLogins } = await supabase
        .from('user_activity_logs')
        .select('user_id')
        .eq('action', 'LOGIN')
        .gte('created_at', today.toISOString());

      const uniqueUsers = new Set(todayLogins?.map(l => l.user_id) || []);

      setStats({
        totalUsers: totalUsers || 0,
        totalAdmins: totalAdmins || 0,
        activeToday: uniqueUsers.size,
        totalLogins: todayLogins?.length || 0,
        newThisWeek: newThisWeek || 0,
        systemHealth: 98,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadRecentActivities = async () => {
    try {
      const { data } = await supabase
        .from('user_activity_logs')
        .select('id, action, created_at, user_id')
        .order('created_at', { ascending: false })
        .limit(5);

      if (data && data.length > 0) {
        const formatted: RecentActivity[] = [];
        for (const log of data) {
          const { data: userData } = await supabase
            .from('users')
            .select('username, user_email')
            .eq('id', log.user_id)
            .single();

          formatted.push({
            id: log.id,
            action: log.action,
            user_email: userData?.user_email || 'System',
            username: userData?.username || 'System',
            created_at: log.created_at,
          });
        }
        setRecentActivities(formatted);
      }
    } catch (error) {
      console.error('Error loading activities:', error);
    }
  };

  const handleLogout = async () => {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (authUser) {
        const { data: profile } = await supabase
          .from('users')
          .select('id')
          .eq('user_email', authUser.email)
          .single();
        if (profile) {
          await supabase.from('user_activity_logs').insert({
            user_id: profile.id,
            action: 'LOGOUT',
            status: 'SUCCESS',
          });
        }
      }
    } catch (error) {
      console.error('Error logging activity:', error);
    }
    await supabase.auth.signOut();
    history.push('/login');
  };

  const doRefresh = async (event: CustomEvent) => {
    await loadDashboardData();
    event.detail.complete();
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'LOGIN': return 'Signed in';
      case 'LOGOUT': return 'Signed out';
      case 'PROMOTE_TO_ADMIN': return 'Promoted to admin';
      case 'VIEW_DASHBOARD': return 'Viewed dashboard';
      default: return action.replace(/_/g, ' ').toLowerCase();
    }
  };

  const getActionAccent = (action: string) => {
    switch (action) {
      case 'LOGIN': return 'accent--green';
      case 'PROMOTE_TO_ADMIN': return 'accent--amber';
      case 'LOGOUT': return 'accent--muted';
      default: return 'accent--blue';
    }
  };

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const displayName = user?.user_firstname || user?.username || 'Admin';
  const initials = displayName.charAt(0).toUpperCase();

  if (isLoading) {
    return (
      <IonPage>
        <IonContent className="db-loading-content">
          <div className="db-loading-inner">
            <IonSpinner name="lines" className="db-spinner" />
            <p className="db-loading-text">Loading</p>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonHeader className="db-header">
        <IonToolbar className="db-toolbar">
          <IonButtons slot="start">
            <IonMenuButton className="db-menu-btn" />
          </IonButtons>
          <IonTitle className="db-title">
            <span className="db-title-wordmark">Admin</span>
          </IonTitle>
          <IonButtons slot="end">
            <div className="db-user-pill">
              <div className="db-user-avatar">{initials}</div>
              <span className="db-user-name">{displayName}</span>
            </div>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="db-content">
        <IonRefresher slot="fixed" onIonRefresh={doRefresh}>
          <IonRefresherContent />
        </IonRefresher>

        <div className="db-page">

          {/* Hero row */}
          <div className="db-hero">
            <div className="db-hero-left">
              <p className="db-hero-greeting">{greeting},</p>
              <h1 className="db-hero-name">{displayName}</h1>
            </div>
            <div className="db-hero-right">
              <div className="db-pulse-dot" />
              <span className="db-pulse-label">All systems operational</span>
            </div>
          </div>

          {/* Stat strip */}
          <div className="db-stat-strip">
            <div className="db-stat-item db-stat-item--primary">
              <span className="db-stat-value">{stats.totalUsers}</span>
              <span className="db-stat-label">Total users</span>
              <span className="db-stat-sub">+{stats.newThisWeek} this week</span>
            </div>
            <div className="db-stat-divider" />
            <div className="db-stat-item">
              <span className="db-stat-value">{stats.totalAdmins}</span>
              <span className="db-stat-label">Administrators</span>
            </div>
            <div className="db-stat-divider" />
            <div className="db-stat-item">
              <span className="db-stat-value">{stats.activeToday}</span>
              <span className="db-stat-label">Active today</span>
              <span className="db-stat-sub">{stats.totalLogins} logins</span>
            </div>
            <div className="db-stat-divider" />
            <div className="db-stat-item">
              <span className="db-stat-value db-stat-value--health">{stats.systemHealth}%</span>
              <span className="db-stat-label">System health</span>
            </div>
          </div>

          {/* Main content columns */}
          <div className="db-columns">

            {/* Activity feed */}
            <div className="db-col db-col--wide">
              <div className="db-panel">
                <div className="db-panel-header">
                  <h2 className="db-panel-title">Recent activity</h2>
                  <button
                    className="db-text-btn"
                    onClick={() => history.push('/activity-logs')}
                  >
                    View all
                  </button>
                </div>

                {recentActivities.length > 0 ? (
                  <ul className="db-activity-list">
                    {recentActivities.map((activity, i) => (
                      <li key={activity.id} className="db-activity-item">
                        <div className={`db-activity-dot ${getActionAccent(activity.action)}`} />
                        <div className="db-activity-body">
                          <span className="db-activity-action">{getActionLabel(activity.action)}</span>
                          <span className="db-activity-user">{activity.username}</span>
                        </div>
                        <span className="db-activity-time">{formatRelativeTime(activity.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="db-empty">
                    <span className="db-empty-text">No recent activity</span>
                  </div>
                )}
              </div>

              {/* System status */}
              <div className="db-panel db-panel--compact">
                <div className="db-panel-header">
                  <h2 className="db-panel-title">System status</h2>
                </div>
                <div className="db-status-grid">
                  {[
                    { label: 'API', status: 'Operational' },
                    { label: 'Database', status: 'Connected' },
                    { label: 'Auth', status: 'Active' },
                  ].map(item => (
                    <div key={item.label} className="db-status-row">
                      <span className="db-status-label">{item.label}</span>
                      <div className="db-status-badge">
                        <div className="db-status-dot" />
                        <span>{item.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="db-col db-col--narrow">
              <div className="db-panel">
                <div className="db-panel-header">
                  <h2 className="db-panel-title">Actions</h2>
                </div>
                <div className="db-actions-list">
                  <button
                    className="db-action-btn db-action-btn--primary"
                    onClick={() => history.push('/users')}
                  >
                    <div className="db-action-icon">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <line x1="23" y1="11" x2="17" y2="11" />
                        <line x1="20" y1="8" x2="20" y2="14" />
                      </svg>
                    </div>
                    <div className="db-action-text">
                      <span className="db-action-name">Manage users</span>
                      <span className="db-action-desc">Add, edit, or remove users</span>
                    </div>
                    <svg className="db-action-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </button>

                  <button
                    className="db-action-btn"
                    onClick={() => history.push('/activity-logs')}
                  >
                    <div className="db-action-icon">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                    </div>
                    <div className="db-action-text">
                      <span className="db-action-name">Activity logs</span>
                      <span className="db-action-desc">Review all system events</span>
                    </div>
                    <svg className="db-action-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </button>

                  <button
                    className="db-action-btn"
                    onClick={() => history.push('/hologram-analytics')}
                  >
                    <div className="db-action-icon">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="20" x2="18" y2="10" />
                        <line x1="12" y1="20" x2="12" y2="4" />
                        <line x1="6" y1="20" x2="6" y2="14" />
                      </svg>
                    </div>
                    <div className="db-action-text">
                      <span className="db-action-name">Hologram Analytics</span>
                      <span className="db-action-desc">Monitor server stats & API logs</span>
                    </div>
                    <svg className="db-action-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </button>

                  <button
                    className="db-action-btn db-action-btn--danger"
                    onClick={handleLogout}
                  >
                    <div className="db-action-icon">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                    </div>
                    <div className="db-action-text">
                      <span className="db-action-name">Sign out</span>
                      <span className="db-action-desc">End your session</span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Dashboard;