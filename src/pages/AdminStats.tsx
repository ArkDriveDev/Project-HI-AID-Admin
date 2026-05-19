// src/pages/AdminStats.tsx
import React, { useEffect, useState } from 'react';
import {
  IonPage,
  IonContent,
  IonIcon,
  IonSpinner
} from '@ionic/react';
import {
  arrowBackOutline,
  statsChartOutline,
  timeOutline,
  checkmarkCircleOutline,
  alertCircleOutline,
  listOutline
} from 'ionicons/icons';
import { useHistory } from 'react-router-dom';
import { supabase } from '../services/supabase';
import { Bar, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import './AdminStats.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ApiLog {
  id: string;
  user_id: string;
  endpoint_name: string;
  response_time_ms: number;
  status_code: number;
  error_message: string | null;
  created_at: string;
}

const AdminStats: React.FC = () => {
  const history = useHistory();
  const [logs, setLogs] = useState<ApiLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalSessions, setTotalSessions] = useState(0);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setIsLoading(true);
      
      // Get current user session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        history.push('/login');
        return;
      }

      // 1. Fetch live API Logs
      const { data: logData, error: logError } = await supabase
        .from('api_response_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (logError) {
        console.error('Error fetching logs:', logError);
      } else {
        setLogs(logData || []);
      }

      // 2. Fetch Sessions Count
      const { count, error: sessionError } = await supabase
        .from('hologram_sessions')
        .select('*', { count: 'exact', head: true });

      if (sessionError) {
        console.error('Error fetching sessions:', sessionError);
      } else {
        setTotalSessions(count || 0);
      }

    } catch (e) {
      console.error('Exception fetching stats:', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Math aggregates
  const totalCalls = logs.length;
  const avgResponseTime = totalCalls > 0 
    ? Math.round(logs.reduce((acc, curr) => acc + curr.response_time_ms, 0) / totalCalls) 
    : 0;
  const successRate = totalCalls > 0 
    ? Math.round((logs.filter(l => l.status_code >= 200 && l.status_code < 300).length / totalCalls) * 100)
    : 100;

  // Aggregate calls per endpoint
  const endpointCounts: Record<string, number> = {};
  logs.forEach(l => {
    endpointCounts[l.endpoint_name] = (endpointCounts[l.endpoint_name] || 0) + 1;
  });

  const barChartData = {
    labels: Object.keys(endpointCounts),
    datasets: [
      {
        label: 'Calls by Feature',
        data: Object.values(endpointCounts),
        backgroundColor: 'rgba(0, 229, 255, 0.65)',
        borderColor: '#00e5ff',
        borderWidth: 2,
        borderRadius: 6,
      }
    ]
  };

  // Historical response times
  const lineChartData = {
    labels: logs.slice(0, 15).reverse().map((_, idx) => `Q${idx + 1}`),
    datasets: [
      {
        fill: true,
        label: 'Response Time (ms)',
        data: logs.slice(0, 15).reverse().map(l => l.response_time_ms),
        backgroundColor: 'rgba(167, 139, 250, 0.25)',
        borderColor: '#a78bfa',
        borderWidth: 3,
        pointBackgroundColor: '#00e5ff',
        pointBorderColor: '#fff',
        pointRadius: 4,
        tension: 0.35,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: '#fff',
          font: { family: 'system-ui' }
        }
      }
    },
    scales: {
      y: {
        grid: { color: 'rgba(255, 255, 255, 0.08)' },
        ticks: { color: 'rgba(255, 255, 255, 0.6)', font: { family: 'system-ui' } }
      },
      x: {
        grid: { color: 'transparent' },
        ticks: { color: 'rgba(255, 255, 255, 0.6)', font: { family: 'system-ui' } }
      }
    }
  };

  return (
    <IonPage style={{ background: '#0a0f1e' }}>
      <IonContent className="admin-stats-content">
        <div className="admin-stats-container">
          
          {/* Header */}
          <div className="admin-header">
            <button className="back-btn" onClick={() => history.push('/dashboard')}>
              <IonIcon icon={arrowBackOutline} />
            </button>
            <div className="title-section">
              <span className="subtitle">ADMIN CONSOLE</span>
              <h1 className="title">Hologram Analytics</h1>
            </div>
            <button className="refresh-btn" onClick={fetchStats} disabled={isLoading}>
              {isLoading ? <IonSpinner name="crescent" /> : 'Refresh'}
            </button>
          </div>

          {isLoading ? (
            <div className="loading-container">
              <IonSpinner name="crescent" />
              <p>Loading analytics data...</p>
            </div>
          ) : (
            <>
              {/* Stat Counters Grid */}
              <div className="stats-counters-grid">
                <div className="stat-card blue-glow">
                  <div className="stat-icon"><IonIcon icon={statsChartOutline} /></div>
                  <div className="stat-info">
                    <span className="stat-label">TOTAL API REQUESTS</span>
                    <strong className="stat-value">{totalCalls}</strong>
                  </div>
                </div>

                <div className="stat-card purple-glow">
                  <div className="stat-icon"><IonIcon icon={timeOutline} /></div>
                  <div className="stat-info">
                    <span className="stat-label">AVG RESPONSE TIME</span>
                    <strong className="stat-value">{avgResponseTime}ms</strong>
                  </div>
                </div>

                <div className="stat-card green-glow">
                  <div className="stat-icon"><IonIcon icon={checkmarkCircleOutline} /></div>
                  <div className="stat-info">
                    <span className="stat-label">API SUCCESS RATE</span>
                    <strong className="stat-value">{successRate}%</strong>
                  </div>
                </div>

                <div className="stat-card gold-glow">
                  <div className="stat-icon"><IonIcon icon={listOutline} /></div>
                  <div className="stat-info">
                    <span className="stat-label">TOTAL SESSIONS</span>
                    <strong className="stat-value">{totalSessions}</strong>
                  </div>
                </div>
              </div>

              {/* Charts Grid */}
              <div className="charts-grid">
                <div className="chart-card">
                  <h3>Endpoint Distribution</h3>
                  <div className="chart-wrapper">
                    {totalCalls > 0 ? (
                      <Bar data={barChartData} options={chartOptions} />
                    ) : (
                      <div className="no-data">No API logs available</div>
                    )}
                  </div>
                </div>

                <div className="chart-card">
                  <h3>Response Latency History</h3>
                  <div className="chart-wrapper">
                    {totalCalls > 0 ? (
                      <Line data={lineChartData} options={chartOptions} />
                    ) : (
                      <div className="no-data">No latency history available</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Logs Table Section */}
              <div className="logs-section">
                <h3 className="section-title">Live Server Request Logs</h3>
                <div className="logs-table-container">
                  <table className="logs-table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Feature / Endpoint</th>
                        <th>Latency</th>
                        <th>Status</th>
                        <th>Errors</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.length > 0 ? (
                        logs.map(log => (
                          <tr key={log.id}>
                            <td className="time-col">
                              {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </td>
                            <td className="endpoint-col">
                              <span className="endpoint-badge">{log.endpoint_name}</span>
                            </td>
                            <td className="latency-col">{log.response_time_ms}ms</td>
                            <td className="status-col">
                              <span className={`status-badge ${log.status_code >= 200 && log.status_code < 300 ? 'status-ok' : 'status-err'}`}>
                                {log.status_code}
                              </span>
                            </td>
                            <td className="error-col">
                              {log.error_message ? (
                                <span className="error-text" title={log.error_message}>
                                  <IonIcon icon={alertCircleOutline} /> {log.error_message}
                                </span>
                              ) : (
                                <span className="success-text">None</span>
                              )}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="no-logs">No server logs recorded yet. Sign in inside the hologram app to begin recording.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

        </div>
      </IonContent>
    </IonPage>
  );
};

export default AdminStats;
