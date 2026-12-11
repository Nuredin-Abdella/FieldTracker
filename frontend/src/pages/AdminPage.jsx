import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { Users, FileText, Activity, Database, TrendingUp, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function AdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalReports: 0,
    openReports: 0,
    resolvedReports: 0,
    activeToday: 0,
    pendingSync: 0
  });
  const [recentUsers, setRecentUsers] = useState([]);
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
        openReports: allReports.filter(r => r.status === 'open').length,
        resolvedReports: allReports.filter(r => r.status === 'resolved').length,
        inProgressReports: allReports.filter(r => r.status === 'in_progress').length,
        closedReports: allReports.filter(r => r.status === 'closed').length,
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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '32px' }}>
          {/* Total Reports */}
          <div style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '14px', color: '#6b7280', fontWeight: '500' }}>Total Reports</span>
              <FileText size={20} style={{ color: '#667eea' }} />
            </div>
            <div style={{ fontSize: '32px', fontWeight: '700', color: '#1f2937' }}>{stats.totalReports}</div>
            <div style={{ fontSize: '12px', color: '#10b981', marginTop: '8px' }}>All time</div>
          </div>

          {/* Open Reports */}
          <div style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '14px', color: '#6b7280', fontWeight: '500' }}>Open</span>
              <AlertTriangle size={20} style={{ color: '#f59e0b' }} />
            </div>
            <div style={{ fontSize: '32px', fontWeight: '700', color: '#1f2937' }}>{stats.openReports}</div>
            <div style={{ fontSize: '12px', color: '#f59e0b', marginTop: '8px' }}>Needs attention</div>
          </div>

          {/* In Progress */}
          <div style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '14px', color: '#6b7280', fontWeight: '500' }}>In Progress</span>
              <Clock size={20} style={{ color: '#3b82f6' }} />
            </div>
            <div style={{ fontSize: '32px', fontWeight: '700', color: '#1f2937' }}>{stats.inProgressReports}</div>
            <div style={{ fontSize: '12px', color: '#3b82f6', marginTop: '8px' }}>Being worked on</div>
          </div>

          {/* Resolved */}
          <div style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '14px', color: '#6b7280', fontWeight: '500' }}>Resolved</span>
              <CheckCircle size={20} style={{ color: '#10b981' }} />
            </div>
            <div style={{ fontSize: '32px', fontWeight: '700', color: '#1f2937' }}>{stats.resolvedReports}</div>
            <div style={{ fontSize: '12px', color: '#10b981', marginTop: '8px' }}>Completed</div>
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
                        <a href={`/reports/${report.id}`} style={{ color: '#667eea', textDecoration: 'none', fontWeight: '500' }}>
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
                          background: report.status === 'open' ? '#dbeafe' : report.status === 'in_progress' ? '#fef3c7' : report.status === 'resolved' ? '#d1fae5' : '#f3f4f6',
                          color: report.status === 'open' ? '#1e40af' : report.status === 'in_progress' ? '#92400e' : report.status === 'resolved' ? '#065f46' : '#6b7280'
                        }}>
                          {report.status.replace('_', ' ')}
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
