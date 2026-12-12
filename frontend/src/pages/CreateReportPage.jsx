import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, AlertCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { useOfflineContext } from '../context/OfflineContext';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';
import { getCategoryOptions } from '../utils/categoryHelpers';

export default function CreateReportPage() {
  const { user } = useAuth();
  const { isOnline, createReport } = useOfflineContext();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    priority: 'medium',
    status: 'draft',
    location: null,
  });

  const [locationLoading, setLocationLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = () => {
    if ('geolocation' in navigator) {
      setLocationLoading(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            location: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            }
          }));
          setLocationLoading(false);
        },
        (error) => {
          console.error('Error getting location:', error);
          setLocationLoading(false);
        }
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }

    if (!formData.category) {
      setError('Please select a category');
      return;
    }

    if (!formData.description.trim()) {
      setError('Description is required');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const reportData = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        priority: formData.priority,
        status: formData.status,
        location_lat: formData.location?.latitude || null,
        location_lng: formData.location?.longitude || null,
        creator_id: user.id,
      };

      await createReport(reportData);
      navigate('/reports');
    } catch (err) {
      setError(err.message || 'Failed to create report');
      setSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const categoryOptions = getCategoryOptions();

  return (
    <Layout>
      {/* Page Title */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{
          fontSize: typography.pageTitle,
          fontWeight: typography.bold,
          color: colors.mainDark,
          marginBottom: '8px',
        }}>
          Report new issue
        </h1>
        <p style={{
          fontSize: typography.metadata,
          color: colors.mutedSecondary,
        }}>
          Provide details about the field infrastructure issue
        </p>
      </div>

      {/* Offline Warning */}
      {!isOnline && (
        <div style={{
          padding: spacing.lg,
          background: '#FEF3C7',
          border: `1px solid ${colors.activityAmber}`,
          borderRadius: borderRadius.sm,
          marginBottom: '24px',
          fontSize: typography.metadata,
          color: '#92400E',
          display: 'flex',
          alignItems: 'center',
          gap: spacing.md,
        }}>
          <AlertCircle size={18} />
          You're offline. This report will be saved locally and synced when you're back online.
        </div>
      )}

      {error && (
        <div style={{
          padding: spacing.lg,
          background: colors.priorityBackground,
          border: `1px solid ${colors.priorityText}`,
          borderRadius: borderRadius.sm,
          marginBottom: '24px',
          fontSize: typography.metadata,
          color: colors.priorityText,
          display: 'flex',
          alignItems: 'center',
          gap: spacing.md,
        }}>
          <AlertCircle size={18} />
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
          <div style={{ marginBottom: spacing.xl }}>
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
              placeholder="e.g., Damaged irrigation pipe"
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

          {/* Category */}
          <div style={{ marginBottom: spacing.xl }}>
            <label style={{
              display: 'block',
              fontSize: typography.sectionHeading,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              marginBottom: '8px',
            }}>
              Category *
            </label>
            <select
              name="category"
              value={formData.category}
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
                cursor: 'pointer',
              }}
            >
              <option value="">Select a category...</option>
              {categoryOptions.map(cat => (
                <option key={cat.value} value={cat.value}>
                  {cat.icon} {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div style={{ marginBottom: spacing.xl }}>
            <label style={{
              display: 'block',
              fontSize: typography.sectionHeading,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              marginBottom: '8px',
            }}>
              Description *
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Provide details about the issue..."
              rows={5}
              required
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
          <div style={{ marginBottom: spacing.xl }}>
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
                    transition: 'all 0.2s',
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

          {/* Location */}
          <div style={{ marginBottom: spacing.xl }}>
            <label style={{
              display: 'block',
              fontSize: typography.sectionHeading,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              marginBottom: '8px',
            }}>
              Location
            </label>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: spacing.md,
              padding: spacing.md,
              background: colors.metadataSurface,
              borderRadius: borderRadius.sm,
              border: `1px solid ${colors.subtleBorder}`,
            }}>
              <MapPin size={18} strokeWidth={1.5} color={colors.primaryGreen} />
              {locationLoading ? (
                <span style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
                  Getting location...
                </span>
              ) : formData.location ? (
                <span style={{ fontSize: typography.metadata, color: colors.mainDark }}>
                  {formData.location.latitude.toFixed(6)}, {formData.location.longitude.toFixed(6)}
                </span>
              ) : (
                <span style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
                  Location not available
                </span>
              )}
              {!locationLoading && (
                <button
                  type="button"
                  onClick={getCurrentLocation}
                  style={{
                    marginLeft: 'auto',
                    padding: '6px 12px',
                    background: colors.white,
                    border: `1px solid ${colors.subtleBorder}`,
                    borderRadius: borderRadius.sm,
                    fontSize: typography.label,
                    fontWeight: typography.semiBold,
                    color: colors.mainDark,
                    cursor: 'pointer',
                  }}
                >
                  Refresh
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div style={{
          display: 'flex',
          gap: spacing.md,
          marginTop: '24px',
        }}>
          <button
            type="button"
            onClick={() => navigate('/reports')}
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
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = colors.metadataSurface;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = colors.white;
            }}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting}
            style={{
              height: components.button.height,
              padding: `0 ${spacing.xl}`,
              background: submitting ? colors.mutedSecondary : colors.primaryGreen,
              border: 'none',
              borderRadius: components.button.borderRadius,
              fontSize: typography.bodyText,
              fontWeight: typography.semiBold,
              color: colors.white,
              cursor: submitting ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              if (!submitting) e.currentTarget.style.background = colors.sidebarBackground;
            }}
            onMouseLeave={(e) => {
              if (!submitting) e.currentTarget.style.background = colors.primaryGreen;
            }}
          >
            {submitting ? 'Creating...' : 'Create issue'}
          </button>
        </div>
      </form>
    </Layout>
  );
}
