import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { Users, FileText, Activity, Database, TrendingUp, AlertTriangle, CheckCircle, Clock, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { getStatusColor, formatStatusForDisplay } from '../utils/statusHelpers';

export default function AdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalReports: 0,
    draft: 0,
    submitted: 0,
    assigned: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0,
    highPriority: 0,
    mediumPriority: 0,
    lowPriority: 0
  });
  const [recentReports, setRecentReports] = useState([]);

  useEffect(() => {
    // Check if user is coordinator (admin)
    if (user?.role !== 'coordinator') {
      navigate('/dashboard');
      return;
    }

    loadAdminData();
  }, [user, navigate]);

  const loadAdminData = async () => {
    try {
      setLoading(true);

      // Load all reports
      const reportsResponse = await api.get('/reports');
      const allReports = reportsResponse.data.reports || [];

      // Calculate stats
      const stats = {
        totalReports: allReports.length,
        draft: allReports.filter(r => r.status === 'draft').length,
        submitted: allReports.filter(r => r.status === 'submitted').length,
        assigned: allReports.filter(r => r.status === 'assigned').length,
        inProgress: allReports.filter(r => r.status === 'in_progress').length,
        resolved: allReports.filter(r => r.status === 'resolved').length,
        rejected: allReports.filter(r => r.status === 'rejected').length,
        highPriority: allReports.filter(r => r.priority === 'high').length,
        mediumPriority: allReports.filter(r => r.priority === 'medium').length,
        lowPriority: allReports.filter(r => r.priority === 'low').length,
      };

      setStats(stats);

      // Get recent reports (last 10)
      const sortedReports = [...allReports].sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
      );
      setRecentReports(sortedReports.slice(0, 10));

    } catch (err) {
      console.error('[Admin] Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'coordinator') {
    return null;
  }

  if (loading) {
    return (
      <Layout>
        <div style={{ padding: '24px', textAlign: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #e5e7eb', borderTopColor: '#667eea', borderRadius: '50%', margin: '0 auto 16px', animation: 'spin 0.8s linear infinite' }}></div>
          <p>Loading admin dashboard...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: '700', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Activity size={32} style={{ color: '#667eea' }} />
            Admin Dashboard
          </h1>
          <p style={{ color: '#6b7280', fontSize: '14px' }}>System overview and management</p>
        </div>

        {/* Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
          {/* Total Reports */}
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>Total Reports</span>
              <FileText size={18} style={{ color: '#667eea' }} />
            </div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: '#1f2937' }}>{stats.totalReports}</div>
          </div>

          {/* Draft */}
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>Draft</span>
              <FileText size={18} style={{ color: '#9ca3af' }} />
            </div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: '#1f2937' }}>{stats.draft}</div>
          </div>

          {/* Submitted */}
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>Submitted</span>
              <AlertTriangle size={18} style={{ color: '#3b82f6' }} />
            </div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: '#1f2937' }}>{stats.submitted}</div>
          </div>

          {/* Assigned */}
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>Assigned</span>
              <Users size={18} style={{ color: '#8b5cf6' }} />
            </div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: '#1f2937' }}>{stats.assigned}</div>
          </div>

          {/* In Progress */}
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>In Progress</span>
              <Clock size={18} style={{ color: '#f59e0b' }} />
            </div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: '#1f2937' }}>{stats.inProgress}</div>
          </div>

          {/* Resolved */}
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>Resolved</span>
              <CheckCircle size={18} style={{ color: '#10b981' }} />
            </div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: '#1f2937' }}>{stats.resolved}</div>
          </div>

          {/* Rejected */}
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>Rejected</span>
              <XCircle size={18} style={{ color: '#ef4444' }} />
            </div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: '#1f2937' }}>{stats.rejected}</div>
          </div>
        </div>

        {/* Priority Breakdown */}
        <div style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #e5e7eb', marginBottom: '32px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>Priority Breakdown</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div style={{ padding: '16px', background: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca' }}>
              <div style={{ fontSize: '14px', color: '#991b1b', marginBottom: '8px', fontWeight: '500' }}>High Priority</div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: '#dc2626' }}>{stats.highPriority}</div>
            </div>
            <div style={{ padding: '16px', background: '#fef3c7', borderRadius: '8px', border: '1px solid #fde68a' }}>
              <div style={{ fontSize: '14px', color: '#92400e', marginBottom: '8px', fontWeight: '500' }}>Medium Priority</div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: '#f59e0b' }}>{stats.mediumPriority}</div>
            </div>
            <div style={{ padding: '16px', background: '#d1fae5', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
              <div style={{ fontSize: '14px', color: '#065f46', marginBottom: '8px', fontWeight: '500' }}>Low Priority</div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: '#10b981' }}>{stats.lowPriority}</div>
            </div>
          </div>
        </div>

        {/* Recent Reports Table */}
        <div style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>Recent Reports</h2>
          
          {recentReports.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px', color: '#6b7280' }}>
              <FileText size={48} style={{ margin: '0 auto 16px', color: '#d1d5db' }} />
              <p>No reports yet</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                    <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Title</th>
                    <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Creator</th>
                    <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Priority</th>
                    <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Status</th>
                    <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {recentReports.map((report) => (
                    <tr key={report.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px' }}>
                        <a href={/reports/} style={{ color: '#667eea', textDecoration: 'none', fontWeight: '500' }}>
                          {report.title}
                        </a>
                      </td>
                      <td style={{ padding: '12px', fontSize: '14px', color: '#6b7280' }}>
                        {report.creator?.fullName || report.creator?.email || 'Unknown'}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span style={{ 
                          padding: '4px 12px', 
                          borderRadius: '12px', 
                          fontSize: '12px', 
                          fontWeight: '500',
                          background: report.priority === 'high' ? '#fee2e2' : report.priority === 'medium' ? '#fef3c7' : '#d1fae5',
                          color: report.priority === 'high' ? '#991b1b' : report.priority === 'medium' ? '#92400e' : '#065f46'
                        }}>
                          {report.priority}
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span style={{ 
                          padding: '4px 12px', 
                          borderRadius: '12px', 
                          fontSize: '12px', 
                          fontWeight: '500',
                          background: ${getStatusColor(report.status)}20,
                          color: getStatusColor(report.status)
                        }}>
                          {formatStatusForDisplay(report.status)}
                        </span>
                      </td>
                      <td style={{ padding: '12px', fontSize: '14px', color: '#6b7280' }}>
                        {new Date(report.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
