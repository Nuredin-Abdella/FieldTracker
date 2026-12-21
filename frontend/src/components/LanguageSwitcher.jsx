import React from 'react';
import { Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { useTranslation } from '../hooks/useTranslation';

export default function LanguageSwitcher({ variant = 'light' }) {
  const { language, setLanguage, t } = useTranslation();

  const isDark = variant === 'dark';

  return (
    <label
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: variant === 'compact' ? '6px 8px' : '6px 10px',
        borderRadius: '8px',
        border: isDark
          ? '1px solid rgba(255, 255, 255, 0.2)'
          : '1px solid rgba(20, 44, 36, 0.18)',
        background: isDark ? 'rgba(255, 255, 255, 0.08)' : '#FFFFFF',
        color: isDark ? '#F7F8F1' : '#142C24',
        fontSize: '12px',
        fontWeight: 500,
        cursor: 'pointer',
        flexShrink: 0,
      }}
    >
      <Globe size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
      <select
        aria-label={t('common.language')}
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        style={{
          border: 'none',
          outline: 'none',
          background: 'transparent',
          color: 'inherit',
          fontSize: '12px',
          fontWeight: 600,
          cursor: 'pointer',
          paddingRight: '2px',
        }}
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option
            key={lang.code}
            value={lang.code}
            style={{ color: '#142C24', background: '#FFFFFF' }}
          >
            {lang.label}
          </option>
        ))}
      </select>
    </label>
  );
}
