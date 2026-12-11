import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, MapPin, User, Calendar, FileText } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';

export default function ReportDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadReport();
  }, [id]);

  const loadReport = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/reports/${id}`);
      setReport(response.data.report);
    } catch (err) {
      console.error('[ReportDetails] Error loading report:', err);
      setError('Failed to load report details');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this report?')) return;
    
    try {
      await api.delete(`/reports/${id}`);
      navigate('/reports');
    } catch (err) {
      console.error('[ReportDetails] Error deleting report:', err);
      alert('Failed to delete report');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'open': return '#3b82f6';
      case 'in_progress': return '#f59e0b';
      case 'resolved': return '#10b981';
      case 'closed': return '#6b7280';
      default: return '#6b7280';
    }
  };

  if (loading) {
    return (
      <Layout>
        <div style={{ textAlign: 'center', padding: '48px', color: '#6b7280' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #e5e7eb', borderTopColor: '#667eea', borderRadius: '50%', margin: '0 auto 16px', animation: 'spin 0.8s linear infinite' }}></div>
          <p>Loading report...</p>
        </div>
      </Layout>
    );
  }

  if (error || !report) {
    return (
      <Layout>
        <div style={{ textAlign: 'center', padding: '48px', color: '#dc2626' }}>
          <p>{error || 'Report not found'}</p>
          <Link to="/reports" style={{ marginTop: '16px', display: 'inline-block', padding: '8px 16px', background: '#667eea', color: 'white', textDecoration: 'none', borderRadius: '6px' }}>
            Back to Reports
          </Link>
        </div>
      </Layout>
    );
  }

  const isOwner = report.creator?.id === user.id;

  return (
    <Layout>
      <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
        <div style={{ marginBottom: '24px' }}>
          <Link to="/reports" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#667eea', textDecoration: 'none', fontSize: '14px' }}>
            <ArrowLeft size={16} />
            Back to Reports
          </Link>
        </div>

        <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <div style={{ flex: 1 }}>
              <h1 style={{ margin: '0 0 8px', fontSize: '24px', fontWeight: '600' }}>{report.title}</h1>
              <span style={{ padding: '4px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: '500', background: `${getStatusColor(report.status)}20`, color: getStatusColor(report.status) }}>
                {report.status.replace('_', ' ')}
              </span>
            </div>
            {isOwner && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <Link
                  to={`/reports/${id}/edit`}
                  style={{ padding: '8px 12px', background: '#667eea', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Edit size={16} />
                  Edit
                </Link>
                <button
                  onClick={handleDelete}
                  style={{ padding: '8px 12px', background: '#dc2626', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Trash2 size={16} />
                  Delete
                </button>
              </div>
            )}
          </div>

          <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '24px', marginTop: '24px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <User size={18} style={{ color: '#6b7280' }} />
                <div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>Created By</div>
                  <div style={{ fontSize: '14px', fontWeight: '500' }}>{report.creator?.fullName || report.creator?.email || 'Unknown'}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Calendar size={18} style={{ color: '#6b7280' }} />
                <div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>Created At</div>
                  <div style={{ fontSize: '14px', fontWeight: '500' }}>
                    {new Date(report.createdAt).toLocaleString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                </div>
              </div>

              {report.location && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', gridColumn: '1 / -1' }}>
                  <MapPin size={18} style={{ color: '#6b7280' }} />
                  <div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>Location</div>
                    <div style={{ fontSize: '14px', fontWeight: '500' }}>
                      {report.location.latitude}, {report.location.longitude}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {report.description && (
              <div style={{ marginTop: '24px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileText size={18} />
                  Description
                </h3>
                <p style={{ margin: 0, fontSize: '14px', color: '#374151', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                  {report.description}
                </p>
              </div>
            )}

            {report.attachments && report.attachments.length > 0 && (
              <div style={{ marginTop: '24px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px' }}>Attachments</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '12px' }}>
                  {report.attachments.map((attachment, index) => (
                    <div key={index} style={{ padding: '12px', border: '1px solid #e5e7eb', borderRadius: '6px', fontSize: '14px', textAlign: 'center' }}>
                      {attachment.filename || `Attachment ${index + 1}`}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
