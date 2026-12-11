import React from 'react';
import { User as UserIcon, Mail, Calendar, Shield } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';

export default function ProfilePage() {
  const { user } = useAuth();

  if (!user) {
    return (
      <Layout>
        <div style={{ padding: '24px', textAlign: 'center' }}>
          <p>Loading profile...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px' }}>
          <UserIcon size={32} />
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '600' }}>Profile</h1>
        </div>

        <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '24px' }}>
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '80px', height: '80px', borderRadius: '50%', background: '#667eea', color: 'white', fontSize: '32px', fontWeight: '600', margin: '0 auto 16px' }}>
              {user.fullName ? user.fullName.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
            </div>
            <h2 style={{ textAlign: 'center', margin: '0 0 8px', fontSize: '20px' }}>
              {user.fullName || 'User'}
            </h2>
            <p style={{ textAlign: 'center', margin: 0, color: '#6b7280', fontSize: '14px' }}>
              {user.role === 'coordinator' ? 'Coordinator' : 'Field Agent'}
            </p>
          </div>

          <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>Account Information</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Mail size={18} style={{ color: '#6b7280' }} />
                <div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>Email</div>
                  <div style={{ fontSize: '14px', fontWeight: '500' }}>{user.email}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Shield size={18} style={{ color: '#6b7280' }} />
                <div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>Role</div>
                  <div style={{ fontSize: '14px', fontWeight: '500' }}>
                    {user.role === 'coordinator' ? 'Coordinator' : 'Field Agent'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <UserIcon size={18} style={{ color: '#6b7280' }} />
                <div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>User ID</div>
                  <div style={{ fontSize: '14px', fontWeight: '500', fontFamily: 'monospace' }}>{user.id}</div>
                </div>
              </div>

              {user.createdAt && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Calendar size={18} style={{ color: '#6b7280' }} />
                  <div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '2px' }}>Member Since</div>
                    <div style={{ fontSize: '14px', fontWeight: '500' }}>
                      {new Date(user.createdAt).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
