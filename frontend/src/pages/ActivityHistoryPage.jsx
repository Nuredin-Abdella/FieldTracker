import React, { useState, useEffect } from 'react';
import { History, Calendar, User, FileText, Filter } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import './ActivityHistoryPage.css';

export default function ActivityHistoryPage() {
  const { user } = useAuth();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // all, create, update, delete

  useEffect(() => {
    loadActivities();
  }, [filter]);

  const loadActivities = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // In a real implementation, this would fetch from an activity/audit log API
      // For now, we'll show a placeholder
      const response = await api.get('/reports', {
        params: { userId: user.id }
      });
      
      // Transform reports into activity entries
      const reportActivities = response.data.reports.map(report => ({
        id: report.id,
        type: 'create',
        reportId: report.id,
        reportTitle: report.title,
        timestamp: report.createdAt,
        user: report.creator
      }));
      
      setActivities(reportActivities);
    } catch (err) {
      console.error('[ActivityHistory] Error loading activities:', err);
      setError('Failed to load activity history');
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'create': return <FileText size={16} />;
      case 'update': return <FileText size={16} />;
      case 'delete': return <FileText size={16} />;
      default: return <History size={16} />;
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case 'create': return 'activity-create';
      case 'update': return 'activity-update';
      case 'delete': return 'activity-delete';
      default: return '';
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined 
    });
  };

  return (
    <Layout>
      <div className="activity-history-page">
        <div className="page-header">
          <div className="header-left">
            <History size={24} />
            <h1>Activity History</h1>
          </div>
        </div>

        <div className="activity-filters">
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All Activities
          </button>
          <button
            className={`filter-btn ${filter === 'create' ? 'active' : ''}`}
            onClick={() => setFilter('create')}
          >
            Created
          </button>
          <button
            className={`filter-btn ${filter === 'update' ? 'active' : ''}`}
            onClick={() => setFilter('update')}
          >
            Updated
          </button>
          <button
            className={`filter-btn ${filter === 'delete' ? 'active' : ''}`}
            onClick={() => setFilter('delete')}
          >
            Deleted
          </button>
        </div>

        {loading && (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading activity history...</p>
          </div>
        )}

        {error && (
          <div className="error-state">
            <p>{error}</p>
            <button onClick={loadActivities}>Try Again</button>
          </div>
        )}

        {!loading && !error && activities.length === 0 && (
          <div className="empty-state">
            <History size={48} />
            <h2>No Activity Yet</h2>
            <p>Your activity history will appear here as you create and modify reports.</p>
          </div>
        )}

        {!loading && !error && activities.length > 0 && (
          <div className="activity-timeline">
            {activities.map((activity) => (
              <div key={activity.id} className={`activity-item ${getActivityColor(activity.type)}`}>
                <div className="activity-icon">
                  {getActivityIcon(activity.type)}
                </div>
                <div className="activity-content">
                  <div className="activity-header">
                    <span className="activity-type">{activity.type}</span>
                    <span className="activity-time">{formatTimestamp(activity.timestamp)}</span>
                  </div>
                  <div className="activity-details">
                    <strong>{activity.reportTitle}</strong>
                  </div>
                  {activity.user && (
                    <div className="activity-user">
                      <User size={14} />
                      <span>{activity.user.fullName || activity.user.email}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
