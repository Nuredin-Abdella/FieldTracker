import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import OfflineContext from '../context/OfflineContext';
import { reportAPI } from '../services/api';
import { getCategoryOptions } from '../utils/categoryHelpers';
import { getAllowedTransitions, formatStatusForDisplay, requiresTransitionReason } from '../utils/statusHelpers';
import { colors, typography, components, spacing, borderRadius } from '../theme/designSystem';

export default function EditReportPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const offlineContext = useContext(OfflineContext);
  const persistenceLayer = offlineContext?.persistenceLayer;
  const updateOfflineReport = offlineContext?.updateReport;
  const isOnline = offlineContext?.isOnline !== false;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [originalStatus, setOriginalStatus] = useState('draft');
  const [isLocalOnly, setIsLocalOnly] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'broken_water_point',
    status: 'draft',
    priority: 'medium',
    address: '',
    notes: ''
  });

  useEffect(() => {
    loadReport();
  }, [id]);

  const loadReport = async () => {
    try {
      setLoading(true);
      setError(null);

      let localReport = null;
      if (persistenceLayer?.reports) {
        localReport = await persistenceLayer.reports.readReport(id);
      }

      let report = null;
      if (isOnline) {
        try {
          const response = await reportAPI.getReport(id);
          report = response.data?.data || response.data?.report;
        } catch {
          if (localReport) {
            report = localReport;
            setIsLocalOnly(true);
          }
        }
      } else if (localReport) {
        report = localReport;
        setIsLocalOnly(true);
      }

      if (!report) {
        setError('Report not found');
        return;
      }

      const creatorId = report.creatorId || report.creator_id || report.userId || report.creator?.id;
      const isCoordinator = user?.role === 'coordinator' || user?.role === 'admin';
      if (creatorId !== user?.id && !isCoordinator) {
        setError('You do not have permission to edit this report');
        return;
      }

      setOriginalStatus(report.status || 'draft');
      setFormData({
        title: report.title || '',
        description: report.description || '',
        category: report.category || 'broken_water_point',
        status: report.status || 'draft',
        priority: report.priority || 'medium',
        address: report.location?.address || '',
        notes: ''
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

    if (formData.title.trim().length < 10) {
      setError('Title must be at least 10 characters');
      return;
    }

    if (formData.description.trim().length < 20) {
      setError('Description must be at least 20 characters');
      return;
    }

    if (
      formData.status !== originalStatus &&
      requiresTransitionReason(originalStatus, formData.status) &&
      !formData.notes.trim()
    ) {
      setError('A reason is required for rejection or reopening');
      return;
    }

    setSaving(true);
    setError(null);

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category,
      priority: formData.priority,
      location: {
        address: formData.address.trim() || null
      }
    };

    if (formData.status !== originalStatus) {
      payload.status = formData.status;
      if (formData.notes.trim()) {
        payload.notes = formData.notes.trim();
      }
    }

    try {
      if (isOnline && !isLocalOnly) {
        await reportAPI.updateReport(id, payload);
      } else if (updateOfflineReport) {
        await updateOfflineReport(id, payload);
      } else {
        throw new Error('Offline update service unavailable');
      }
      navigate(`/reports/${id}`);
    } catch (err) {
      console.error('[EditReport] Error saving:', err);
      setError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          err.message ||
          'Failed to save changes'
      );
      setSaving(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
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
        <div style={{ ...components.card, textAlign: 'center', padding: '48px', color: colors.priorityText }}>
          {error}
        </div>
      </Layout>
    );
  }

  const categoryOptions = getCategoryOptions();
  const allowedNext = getAllowedTransitions(originalStatus, user?.role);
  const statusOptions = [originalStatus, ...allowedNext];

  return (
    <Layout>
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
            cursor: 'pointer'
          }}
        >
          <ArrowLeft size={16} strokeWidth={2} />
          Back to issue
        </button>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: typography.pageTitle, fontWeight: typography.bold, color: colors.mainDark, marginBottom: '8px' }}>
          Edit issue
        </h1>
        <p style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
          {isOnline && !isLocalOnly
            ? 'Update issue details'
            : 'Editing locally — changes will sync automatically when connectivity returns'}
        </p>
      </div>

      {error && (
        <div
          style={{
            padding: spacing.lg,
            background: colors.priorityBackground,
            border: `1px solid ${colors.priorityText}`,
            borderRadius: borderRadius.sm,
            marginBottom: '24px',
            fontSize: typography.metadata,
            color: colors.priorityText
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ ...components.card, maxWidth: '730px' }}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: typography.sectionHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '8px' }}>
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
                color: colors.mainDark
              }}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: typography.sectionHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '8px' }}>
              Category *
            </label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              style={{
                width: '100%',
                height: '42px',
                padding: '0 14px',
                border: `1px solid ${colors.subtleBorder}`,
                borderRadius: borderRadius.sm,
                fontSize: typography.bodyText,
                background: colors.white
              }}
            >
              {categoryOptions.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.icon} {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: typography.sectionHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '8px' }}>
              Description *
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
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

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: typography.sectionHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '8px' }}>
              Location Address
            </label>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="Location address"
              style={{
                width: '100%',
                height: '42px',
                padding: '0 14px',
                border: `1px solid ${colors.subtleBorder}`,
                borderRadius: borderRadius.sm,
                fontSize: typography.bodyText,
                background: colors.white
              }}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: typography.sectionHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '8px' }}>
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

          {statusOptions.length > 1 && (
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: typography.sectionHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '8px' }}>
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
                  background: colors.white
                }}
              >
                {statusOptions.map((st) => (
                  <option key={st} value={st}>
                    {formatStatusForDisplay(st)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {formData.status !== originalStatus && (
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: typography.sectionHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: '8px' }}>
                Workflow Notes {requiresTransitionReason(originalStatus, formData.status) ? '*' : ''}
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows={2}
                placeholder="Reason or notes for status change..."
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  border: `1px solid ${colors.subtleBorder}`,
                  borderRadius: borderRadius.sm,
                  fontFamily: typography.fontFamily
                }}
              />
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: spacing.md, marginTop: '24px' }}>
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
              cursor: 'pointer'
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
              cursor: saving ? 'not-allowed' : 'pointer'
            }}
          >
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </Layout>
  );
}
