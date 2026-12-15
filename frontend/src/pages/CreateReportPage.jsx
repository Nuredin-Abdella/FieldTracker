import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, AlertCircle, Save, Send } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { useOfflineContext } from '../context/OfflineContext';
import DraftAutoSaveIndicator from '../components/offline/DraftAutoSaveIndicator';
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
    status: 'submitted',
    address: '',
    location: null
  });

  const [locationLoading, setLocationLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [lastDraftSave, setLastDraftSave] = useState(null);

  useEffect(() => {
    getCurrentLocation();
    const saved = localStorage.getItem('fieldtracks_unsaved_report');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setFormData((prev) => ({ ...prev, ...parsed }));
      } catch {
        // Ignore malformed local draft
      }
    }
  }, []);

  useEffect(() => {
    if (formData.title || formData.description || formData.category) {
      const timer = setTimeout(() => {
        localStorage.setItem('fieldtracks_unsaved_report', JSON.stringify(formData));
        setLastDraftSave(Date.now());
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [formData]);

  const getCurrentLocation = () => {
    if ('geolocation' in navigator) {
      setLocationLoading(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData((prev) => ({
            ...prev,
            location: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude
            }
          }));
          setLocationLoading(false);
        },
        () => {
          setLocationLoading(false);
        },
        { timeout: 5000 }
      );
    }
  };

  const submitWithStatus = async (targetStatus) => {
    const trimmedTitle = formData.title.trim();
    const trimmedDescription = formData.description.trim();

    if (trimmedTitle.length < 10 || trimmedTitle.length > 200) {
      setError('Title must be between 10 and 200 characters');
      return;
    }

    if (!formData.category) {
      setError('Please select a category');
      return;
    }

    if (trimmedDescription.length < 20 || trimmedDescription.length > 2000) {
      setError('Description must be between 20 and 2000 characters');
      return;
    }

    if (!formData.address.trim() && !formData.location) {
      setError('Please provide a location address or GPS coordinates');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const reportData = {
        title: trimmedTitle,
        description: trimmedDescription,
        category: formData.category,
        priority: formData.priority,
        status: targetStatus,
        location: {
          lat: formData.location?.latitude ?? null,
          lng: formData.location?.longitude ?? null,
          address: formData.address.trim() || null
        },
        userId: user.id,
        creatorId: user.id,
        creator: {
          id: user.id,
          email: user.email,
          fullName: user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim()
        },
        createdAt: new Date().toISOString()
      };

      await createReport(reportData);
      localStorage.removeItem('fieldtracks_unsaved_report');
      navigate('/reports/my');
    } catch (err) {
      setError(err.message || 'Failed to create report');
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await submitWithStatus(formData.status);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const categoryOptions = getCategoryOptions();

  return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
        <div>
          <h1
            style={{
              fontSize: typography.pageTitle,
              fontWeight: typography.bold,
              color: colors.mainDark,
              marginBottom: '8px'
            }}
          >
            Report new issue
          </h1>
          <p style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
            Provide details about the field infrastructure issue
          </p>
        </div>
        <DraftAutoSaveIndicator lastSaveTime={lastDraftSave} position="inline" />
      </div>

      {!isOnline && (
        <div
          style={{
            padding: spacing.lg,
            background: '#FEF3C7',
            border: `1px solid ${colors.activityAmber}`,
            borderRadius: borderRadius.sm,
            marginBottom: '24px',
            fontSize: typography.metadata,
            color: '#92400E',
            display: 'flex',
            alignItems: 'center',
            gap: spacing.md
          }}
        >
          <AlertCircle size={18} />
          You&apos;re offline. This report will be saved locally and synchronized automatically when connectivity returns.
        </div>
      )}

      {error && (
        <div
          style={{
            padding: spacing.lg,
            background: colors.priorityBackground,
            border: `1px solid ${colors.priorityText}`,
            borderRadius: borderRadius.sm,
            marginBottom: '24px',
            fontSize: typography.metadata,
            color: colors.priorityText,
            display: 'flex',
            alignItems: 'center',
            gap: spacing.md
          }}
        >
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ ...components.card, maxWidth: '730px' }}>
          <div style={{ marginBottom: spacing.xl }}>
            <label
              style={{
                display: 'block',
                fontSize: typography.sectionHeading,
                fontWeight: typography.semiBold,
                color: colors.mainDark,
                marginBottom: '8px'
              }}
            >
              Issue title * (10-200 chars)
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Broken main water pump at Sector 4"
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
                color: colors.mainDark
              }}
            />
          </div>

          <div style={{ marginBottom: spacing.xl }}>
            <label
              style={{
                display: 'block',
                fontSize: typography.sectionHeading,
                fontWeight: typography.semiBold,
                color: colors.mainDark,
                marginBottom: '8px'
              }}
            >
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
                cursor: 'pointer'
              }}
            >
              <option value="">Select a category...</option>
              {categoryOptions.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.icon} {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: spacing.xl }}>
            <label
              style={{
                display: 'block',
                fontSize: typography.sectionHeading,
                fontWeight: typography.semiBold,
                color: colors.mainDark,
                marginBottom: '8px'
              }}
            >
              Description * (20-2000 chars)
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the problem, impact, and any urgent safety details..."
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
                resize: 'vertical'
              }}
            />
          </div>

          <div style={{ marginBottom: spacing.xl }}>
            <label
              style={{
                display: 'block',
                fontSize: typography.sectionHeading,
                fontWeight: typography.semiBold,
                color: colors.mainDark,
                marginBottom: '8px'
              }}
            >
              Priority
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: spacing.md }}>
              {['low', 'medium', 'high', 'critical'].map((priority) => (
                <label
                  key={priority}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '42px',
                    padding: '0 14px',
                    border: `1px solid ${formData.priority === priority ? colors.primaryGreen : colors.subtleBorder}`,
                    background: formData.priority === priority ? `${colors.primaryGreen}15` : colors.white,
                    borderRadius: borderRadius.sm,
                    fontSize: typography.bodyText,
                    fontWeight: typography.medium,
                    color: formData.priority === priority ? colors.primaryGreen : colors.mainDark,
                    cursor: 'pointer',
                    textTransform: 'capitalize'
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

          <div style={{ marginBottom: spacing.xl }}>
            <label
              style={{
                display: 'block',
                fontSize: typography.sectionHeading,
                fontWeight: typography.semiBold,
                color: colors.mainDark,
                marginBottom: '8px'
              }}
            >
              Location / Address *
            </label>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="e.g., Well #4, North Village Road"
              style={{
                width: '100%',
                height: '42px',
                padding: '0 14px',
                marginBottom: '10px',
                border: `1px solid ${colors.subtleBorder}`,
                borderRadius: borderRadius.sm,
                fontSize: typography.bodyText,
                fontFamily: typography.fontFamily,
                background: colors.white,
                color: colors.mainDark
              }}
            />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: spacing.md,
                padding: spacing.md,
                background: colors.metadataSurface,
                borderRadius: borderRadius.sm,
                border: `1px solid ${colors.subtleBorder}`
              }}
            >
              <MapPin size={18} strokeWidth={1.5} color={colors.primaryGreen} />
              {locationLoading ? (
                <span style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
                  Getting GPS coordinates...
                </span>
              ) : formData.location ? (
                <span style={{ fontSize: typography.metadata, color: colors.mainDark }}>
                  GPS: {formData.location.latitude.toFixed(6)}, {formData.location.longitude.toFixed(6)}
                </span>
              ) : (
                <span style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
                  GPS coordinates unavailable (enter address above)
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
                    cursor: 'pointer'
                  }}
                >
                  Refresh GPS
                </button>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.md, marginTop: '24px' }}>
          <button
            type="button"
            onClick={() => navigate('/reports/my')}
            style={{
              height: components.button.height,
              padding: `0 ${spacing.xl}`,
              background: colors.white,
              border: `1px solid ${colors.subtleBorder}`,
              borderRadius: components.button.borderRadius,
              fontSize: typography.bodyText,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => submitWithStatus('draft')}
            style={{
              height: components.button.height,
              padding: `0 ${spacing.xl}`,
              background: colors.metadataSurface,
              border: `1px solid ${colors.subtleBorder}`,
              borderRadius: components.button.borderRadius,
              fontSize: typography.bodyText,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              cursor: submitting ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Save size={16} />
            <span>Save as Draft</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => submitWithStatus('submitted')}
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
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Send size={16} />
            <span>{submitting ? 'Saving...' : 'Submit Report'}</span>
          </button>
        </div>
      </form>
    </Layout>
  );
}
