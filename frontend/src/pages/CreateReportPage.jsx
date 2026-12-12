import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Upload } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { useOfflineContext } from '../context/OfflineContext';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';

export default function CreateReportPage() {
  const { user } = useAuth();
  const { isOnline } = useOfflineContext();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    status: 'draft',
    location: null,
  });

  const [locationLoading, setLocationLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Get current location on mount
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

    setSubmitting(true);
    setError('');

    try {
      // This would be your actual API call
      // For now, just navigate back
      setTimeout(() => {
        navigate('/reports');
      }, 1000);
    } catch (err) {
      setError('Failed to create report');
      setSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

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
          Provide details about the field issue
        </p>
      </div>

      {/* Offline Warning */}
      {!isOnline && (
        <div style={{
          padding: spacing.lg,
          background: '#FEF3C7',
          border: '1px solid ${colors.activityAmber}',
          borderRadius: borderRadius.sm,
          marginBottom: '24px',
          fontSize: typography.metadata,
          color: '#92400E',
        }}>
          You're offline. This report will be saved locally and synced when you're back online.
        </div>
      )}

      {error && (
        <div style={{
          padding: spacing.lg,
          background: colors.priorityBackground,
          border: '1px solid ${colors.activityAmber}',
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
              placeholder="e.g., Damaged irrigation pipe"
              required
              style={{
                width: '100%',
                height: '42px',
                padding: '0 14px',
                border: '1px solid ${colors.activityAmber}',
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
              placeholder="Provide details about the issue..."
              rows={5}
              style={{
                width: '100%',
                padding: '12px 14px',
                border: '1px solid ${colors.activityAmber}',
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
                    border: '1px solid ${colors.activityAmber}',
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

          {/* Location */}
          <div style={{ marginBottom: '20px' }}>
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
                    border: '1px solid ${colors.activityAmber}',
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
              border: '1px solid ${colors.activityAmber}',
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
            }}
          >
            {submitting ? 'Creating...' : 'Create issue'}
          </button>
        </div>
      </form>
    </Layout>
  );
}
