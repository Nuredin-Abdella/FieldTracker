import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';

export default function EditReportPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'draft',
    priority: 'medium',
  });

  useEffect(() => {
    loadReport();
  }, [id]);

  const loadReport = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/reports/${id}`);
      const report = response.data.report;
      
      if (report.creator?.id !== user.id && user.role !== 'coordinator') {
        setError('You do not have permission to edit this report');
        return;
      }

      setFormData({
        title: report.title,
        description: report.description || '',
        status: report.status,
        priority: report.priority || 'medium',
      });
    } catch (err) {
      console.error('[EditReport] Error loading report:', err);
      setError('Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await api.put(`/reports/${id}`, formData);
      navigate(`/reports/${id}`);
    } catch (err) {
      console.error('[EditReport] Error saving:', err);
      setError('Failed to save changes');
      setSaving(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  if (loading) {
    return (
      <Layout>
        <div style={{ padding: '48px', textAlign: 'center', color: colors.mutedSecondary }}>
          Loading...
        </div>
      </Layout>
    );
  }

  if (error && !formData.title) {
    return (
      <Layout>
        <div style={{
          ...components.card,
          textAlign: 'center',
          padding: '48px',
          color: colors.priorityText,
        }}>
          {error}
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Back Link */}
      <div style={{ marginBottom: '20px' }}>
        <button
          onClick={() => navigate(`/reports/${id}`)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 0',
            background: 'none',
            border: 'none',
            color: colors.primaryGreen,
            fontSize: typography.metadata,
            fontWeight: typography.medium,
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={16} strokeWidth={2} />
          Back to issue
        </button>
      </div>

      {/* Page Title */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{
          fontSize: typography.pageTitle,
          fontWeight: typography.bold,
          color: colors.mainDark,
          marginBottom: '8px',
        }}>
          Edit issue
        </h1>
        <p style={{
          fontSize: typography.metadata,
          color: colors.mutedSecondary,
        }}>
          Update issue details
        </p>
      </div>

      {error && (
        <div style={{
          padding: spacing.lg,
          background: colors.priorityBackground,
          border: `1px solid ${colors.subtleBorder}`,
          borderRadius: borderRadius.sm,
          marginBottom: '24px',
          fontSize: typography.metadata,
          color: colors.priorityText,
        }}>
          {error}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit}>
        <div style={{
          ...components.card,
          maxWidth: '730px',
        }}>
          {/* Title */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{
              display: 'block',
              fontSize: typography.sectionHeading,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              marginBottom: '8px',
            }}>
              Issue title *
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              style={{
                width: '100%',
                height: '42px',
                padding: '0 14px',
                border: `1px solid ${colors.subtleBorder}`,
                borderRadius: borderRadius.sm,
                fontSize: typography.bodyText,
                fontFamily: typography.fontFamily,
                background: colors.white,
                color: colors.mainDark,
              }}
            />
          </div>

          {/* Description */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{
              display: 'block',
              fontSize: typography.sectionHeading,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              marginBottom: '8px',
            }}>
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={5}
              style={{
                width: '100%',
                padding: '12px 14px',
                border: `1px solid ${colors.subtleBorder}`,
                borderRadius: borderRadius.sm,
                fontSize: typography.bodyText,
                fontFamily: typography.fontFamily,
                background: colors.white,
                color: colors.mainDark,
                resize: 'vertical',
              }}
            />
          </div>

          {/* Priority */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{
              display: 'block',
              fontSize: typography.sectionHeading,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              marginBottom: '8px',
            }}>
              Priority
            </label>
            <div style={{ display: 'flex', gap: spacing.md }}>
              {['low', 'medium', 'high'].map((priority) => (
                <label
                  key={priority}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '42px',
                    padding: '0 14px',
                    border: `1px solid ${colors.subtleBorder}`,
                    background: formData.priority === priority ? `${colors.primaryGreen}10` : colors.white,
                    borderRadius: borderRadius.sm,
                    fontSize: typography.bodyText,
                    fontWeight: typography.medium,
                    color: formData.priority === priority ? colors.primaryGreen : colors.mainDark,
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                  }}
                >
                  <input
                    type="radio"
                    name="priority"
                    value={priority}
                    checked={formData.priority === priority}
                    onChange={handleChange}
                    style={{ display: 'none' }}
                  />
                  {priority}
                </label>
              ))}
            </div>
          </div>

          {/* Status - Only for coordinators */}
          {user?.role === 'coordinator' && (
            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block',
                fontSize: typography.sectionHeading,
                fontWeight: typography.semiBold,
                color: colors.mainDark,
                marginBottom: '8px',
              }}>
                Status
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                style={{
                  width: '100%',
                  height: '42px',
                  padding: '0 14px',
                  border: `1px solid ${colors.subtleBorder}`,
                  borderRadius: borderRadius.sm,
                  fontSize: typography.bodyText,
                  fontFamily: typography.fontFamily,
                  background: colors.white,
                  color: colors.mainDark,
                  cursor: 'pointer',
                }}
              >
                <option value="draft">Draft</option>
                <option value="submitted">Open</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          )}
        </div>

        {/* Form Actions */}
        <div style={{
          display: 'flex',
          gap: spacing.md,
          marginTop: '24px',
        }}>
          <button
            type="button"
            onClick={() => navigate(`/reports/${id}`)}
            style={{
              height: components.button.height,
              padding: `0 ${spacing.xl}`,
              background: colors.white,
              border: `1px solid ${colors.subtleBorder}`,
              borderRadius: components.button.borderRadius,
              fontSize: typography.bodyText,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            style={{
              height: components.button.height,
              padding: `0 ${spacing.xl}`,
              background: saving ? colors.mutedSecondary : colors.primaryGreen,
              border: 'none',
              borderRadius: components.button.borderRadius,
              fontSize: typography.bodyText,
              fontWeight: typography.semiBold,
              color: colors.white,
              cursor: saving ? 'not-allowed' : 'pointer',
            }}
          >
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </Layout>
  );
}
