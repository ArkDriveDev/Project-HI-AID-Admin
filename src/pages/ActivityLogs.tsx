// src/pages/ActivityLogs.tsx
import { useState, useEffect } from 'react';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonModal,
  IonToolbar as IonModalToolbar,
  IonItemDivider,
  IonFab,
  IonFabButton,
  IonIcon,
  IonNote,
} from '@ionic/react';
import { 
  downloadOutline, 
  closeOutline,
  timeOutline,
  locationOutline,
  checkmarkCircle,
  closeCircle,
  logIn,
  logOut,
  people,
  alertCircle,
  calendarNumber,
  eye,
  search,
  grid,
  list,
  globe,
  chevronForward,
  personCircle,
  wifi,
  server
} from 'ionicons/icons';
import { supabase } from '../services/supabase';
import './ActivityLogs.css';

interface ActivityLog {
  id: string;
  user_id: string | null;
  action: string;
  status: string | null;
  ip_address: string | null;
  user_agent: string | null;
  details: any;
  created_at: string;
  users?: {
    username: string;
    user_email: string;
  };
}

const ActivityLogs: React.FC = () => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  useEffect(() => {
    loadLogs();
  }, []);

  useEffect(() => {
    filterLogs();
  }, [searchText, filterAction, filterStatus, logs]);

  const loadLogs = async () => {
    try {
      const { data: logsData, error: logsError } = await supabase
        .from('user_activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (logsError) throw logsError;

      if (logsData && logsData.length > 0) {
        const userIds = [...new Set(logsData.map(log => log.user_id).filter(id => id))];
        let usersMap = new Map();
        
        if (userIds.length > 0) {
          const { data: usersData } = await supabase
            .from('users')
            .select('id, username, user_email')
            .in('id', userIds);
            
          if (usersData) {
            usersData.forEach(user => usersMap.set(user.id, user));
          }
        }
        
        const combinedLogs = logsData.map(log => ({
          ...log,
          users: log.user_id ? usersMap.get(log.user_id) : null
        }));
        
        setLogs(combinedLogs);
        setFilteredLogs(combinedLogs);
      }
    } catch (error) {
      console.error('Error loading logs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterLogs = () => {
    let filtered = [...logs];
    if (filterAction !== 'all') {
      filtered = filtered.filter(log => log.action === filterAction);
    }
    if (filterStatus !== 'all') {
      filtered = filtered.filter(log => log.status === filterStatus);
    }
    if (searchText) {
      const search = searchText.toLowerCase();
      filtered = filtered.filter(log => 
        log.action?.toLowerCase().includes(search) ||
        log.users?.username?.toLowerCase().includes(search) ||
        log.users?.user_email?.toLowerCase().includes(search) ||
        log.ip_address?.toLowerCase().includes(search)
      );
    }
    setFilteredLogs(filtered);
  };

  const getActionConfig = (action: string) => {
    const configs: Record<string, { color: string; icon: any; label: string }> = {
      LOGIN: { color: '#10b981', icon: logIn, label: 'Login' },
      LOGOUT: { color: '#f59e0b', icon: logOut, label: 'Logout' },
      PROMOTE_TO_ADMIN: { color: '#ef4444', icon: people, label: 'Promotion' },
      VIEW_DASHBOARD: { color: '#8b5cf6', icon: eye, label: 'Dashboard' },
      CREATE_USER: { color: '#3b82f6', icon: personCircle, label: 'Create User' },
      DELETE_USER: { color: '#ef4444', icon: closeCircle, label: 'Delete User' },
    };
    return configs[action] || { color: '#6b7280', icon: alertCircle, label: action };
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getFullDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const exportToCSV = () => {
    const headers = ['Action', 'Status', 'User', 'Email', 'IP Address', 'Time'];
    const csvData = filteredLogs.map(log => [
      log.action, log.status || '', log.users?.username || 'Unknown',
      log.users?.user_email || '', log.ip_address || '', getFullDate(log.created_at)
    ]);
    const csvContent = [headers, ...csvData].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const stats = {
    total: logs.length,
    success: logs.filter(l => l.status === 'SUCCESS').length,
    failed: logs.filter(l => l.status === 'FAILED').length,
    uniqueUsers: new Set(logs.map(l => l.user_id)).size,
  };

  // Skeleton Loader - NO TEXT
  const SkeletonLoader = () => (
    <div className="skeleton-container">
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} className="skeleton-item">
          <div className="skeleton-icon"></div>
          <div className="skeleton-content">
            <div className="skeleton-line" style={{ width: '30%' }}></div>
            <div className="skeleton-line" style={{ width: '60%' }}></div>
            <div className="skeleton-line" style={{ width: '40%' }}></div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <IonPage className="activity-logs-page">
      <IonHeader className="ion-no-border">
        <IonToolbar className="toolbar-clean">
          <IonButtons slot="start">
            <IonBackButton defaultHref="/dashboard" text="" />
          </IonButtons>
          <IonTitle className="page-title">Activity Logs</IonTitle>
          <IonButtons slot="end">
            <button className="header-btn" onClick={exportToCSV}>
              <IonIcon icon={downloadOutline} />
            </button>
          </IonButtons>
        </IonToolbar>

        {/* Search Bar */}
        <div className="search-section">
          <div className="search-container">
            <IonIcon icon={search} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search by user, action, or IP..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            {searchText && (
              <button className="search-clear" onClick={() => setSearchText('')}>
                <IonIcon icon={closeOutline} />
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="filters-section">
          <div className="filters-scroll">
            <select 
              className="filter-select" 
              value={filterAction} 
              onChange={(e) => setFilterAction(e.target.value)}
            >
              <option value="all">All Actions</option>
              <option value="LOGIN">Login</option>
              <option value="LOGOUT">Logout</option>
              <option value="PROMOTE_TO_ADMIN">Promotion</option>
              <option value="VIEW_DASHBOARD">Dashboard</option>
            </select>

            <select 
              className="filter-select" 
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="SUCCESS">Success</option>
              <option value="FAILED">Failed</option>
            </select>

            <div className="view-toggle">
              <button 
                className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
              >
                <IonIcon icon={list} />
              </button>
              <button 
                className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <IonIcon icon={grid} />
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="stats-section">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#3b82f610', color: '#3b82f6' }}>
                <IonIcon icon={calendarNumber} />
              </div>
              <div className="stat-info">
                <div className="stat-value">{stats.total}</div>
                <div className="stat-label">Total Events</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#10b98110', color: '#10b981' }}>
                <IonIcon icon={checkmarkCircle} />
              </div>
              <div className="stat-info">
                <div className="stat-value">{stats.success}</div>
                <div className="stat-label">Successful</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#ef444410', color: '#ef4444' }}>
                <IonIcon icon={closeCircle} />
              </div>
              <div className="stat-info">
                <div className="stat-value">{stats.failed}</div>
                <div className="stat-label">Failed</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#8b5cf610', color: '#8b5cf6' }}>
                <IonIcon icon={people} />
              </div>
              <div className="stat-info">
                <div className="stat-value">{stats.uniqueUsers}</div>
                <div className="stat-label">Active Users</div>
              </div>
            </div>
          </div>
        </div>
      </IonHeader>

      <IonContent className="content-area">
        {isLoading ? (
          <SkeletonLoader />
        ) : filteredLogs.length === 0 ? (
          <div className="empty-state">
            <IonIcon icon={alertCircle} className="empty-icon" />
            <h3>No activity found</h3>
            <p>Try adjusting your search or filters</p>
          </div>
        ) : viewMode === 'list' ? (
          <div className="list-view">
            {filteredLogs.map((log) => {
              const config = getActionConfig(log.action);
              return (
                <div 
                  key={log.id} 
                  className="log-item"
                  onClick={() => {
                    setSelectedLog(log);
                    setShowModal(true);
                  }}
                >
                  <div className="log-item-left">
                    <div className="log-icon" style={{ background: `${config.color}15`, color: config.color }}>
                      <IonIcon icon={config.icon} />
                    </div>
                  </div>
                  <div className="log-item-center">
                    <div className="log-header">
                      <span className="log-action" style={{ color: config.color }}>{config.label}</span>
                      <span className={`log-status ${log.status?.toLowerCase()}`}>
                        {log.status || 'UNKNOWN'}
                      </span>
                    </div>
                    <div className="log-user">
                      <strong>{log.users?.username || 'Unknown User'}</strong>
                      <IonNote>{log.users?.user_email || 'No email'}</IonNote>
                    </div>
                    <div className="log-meta">
                      {log.ip_address && (
                        <span className="meta-tag">
                          <IonIcon icon={globe} />
                          {log.ip_address}
                        </span>
                      )}
                      <span className="meta-tag">
                        <IonIcon icon={timeOutline} />
                        {formatDate(log.created_at)}
                      </span>
                    </div>
                  </div>
                  <div className="log-item-right">
                    <IonIcon icon={chevronForward} className="chevron-icon" />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid-view">
            <div className="grid-container">
              {filteredLogs.map((log) => {
                const config = getActionConfig(log.action);
                return (
                  <div 
                    key={log.id} 
                    className="grid-card"
                    onClick={() => {
                      setSelectedLog(log);
                      setShowModal(true);
                    }}
                  >
                    <div className="card-header">
                      <div className="card-badge" style={{ background: `${config.color}15`, color: config.color }}>
                        <IonIcon icon={config.icon} />
                        <span>{config.label}</span>
                      </div>
                      <span className={`status-dot ${log.status?.toLowerCase()}`} />
                    </div>
                    <div className="card-body">
                      <div className="card-user">
                        <div className="user-avatar" style={{ background: config.color }}>
                          {log.users?.username?.charAt(0).toUpperCase() || '?'}
                        </div>
                        <div className="user-details">
                          <div className="user-name">{log.users?.username || 'Unknown'}</div>
                          <div className="user-email">{log.users?.user_email || 'No email'}</div>
                        </div>
                      </div>
                      {log.ip_address && (
                        <div className="card-ip">
                          <IonIcon icon={locationOutline} />
                          <span>{log.ip_address}</span>
                        </div>
                      )}
                      <div className="card-time">
                        <IonIcon icon={timeOutline} />
                        <span>{getFullDate(log.created_at)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </IonContent>

      <IonModal isOpen={showModal} onDidDismiss={() => setShowModal(false)}>
        <IonHeader>
          <IonModalToolbar>
            <IonTitle>Activity Details</IonTitle>
            <IonButtons slot="end">
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <IonIcon icon={closeOutline} />
              </button>
            </IonButtons>
          </IonModalToolbar>
        </IonHeader>
        <IonContent className="ion-padding">
          {selectedLog && (
            <div className="modal-content">
              <div className="modal-header">
                <div className="modal-badges">
                  <span className="modal-badge" style={{ background: getActionConfig(selectedLog.action).color }}>
                    {selectedLog.action}
                  </span>
                  <span className={`modal-status ${selectedLog.status?.toLowerCase()}`}>
                    {selectedLog.status || 'N/A'}
                  </span>
                </div>
              </div>

              <IonItemDivider>
                <IonIcon icon={personCircle} />
                <span>User Information</span>
              </IonItemDivider>
              <div className="detail-section">
                <p><strong>Username:</strong> {selectedLog.users?.username || 'Unknown'}</p>
                <p><strong>Email:</strong> {selectedLog.users?.user_email || 'No email'}</p>
                <p><strong>User ID:</strong> {selectedLog.user_id || 'N/A'}</p>
              </div>

              <IonItemDivider>
                <IonIcon icon={server} />
                <span>Technical Details</span>
              </IonItemDivider>
              <div className="detail-section">
                <p><strong>IP Address:</strong> {selectedLog.ip_address || 'Not recorded'}</p>
                <p><strong>User Agent:</strong> {selectedLog.user_agent || 'Not recorded'}</p>
                <p><strong>Timestamp:</strong> {getFullDate(selectedLog.created_at)}</p>
              </div>

              {selectedLog.details && Object.keys(selectedLog.details).length > 0 && (
                <>
                  <IonItemDivider>
                    <IonIcon icon={wifi} />
                    <span>Additional Details</span>
                  </IonItemDivider>
                  <div className="detail-section json-section">
                    <pre>{JSON.stringify(selectedLog.details, null, 2)}</pre>
                  </div>
                </>
              )}
            </div>
          )}
        </IonContent>
      </IonModal>

      <IonFab vertical="bottom" horizontal="end" slot="fixed">
        <IonFabButton onClick={exportToCSV} className="fab-button">
          <IonIcon icon={downloadOutline} />
        </IonFabButton>
      </IonFab>
    </IonPage>
  );
};

export default ActivityLogs;