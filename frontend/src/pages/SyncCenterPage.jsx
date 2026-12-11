import React, { useState, useEffect } from 'react';
import { RefreshCw, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useOffline } from '../context/OfflineContext';

export default function SyncCenterPage() {
  const { isOnline, pendingOperations, getOperations, refreshOfflineState } = useOffline();
  const [operations, setOperations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOperations();
  }, [pendingOperations]);

  const loadOperations = async () => {
    try {
      setLoading(true);
      if (getOperations) {
        const ops = await getOperations({ status: 'pending' });
        setOperations(ops || []);
      }
    } catch (err) {
      console.error('[SyncCenter] Error loading operations:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (refreshOfflineState) {
      await refreshOfflineState();
    }
    await loadOperations();
  };

  return (
    <Layout>
      <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <RefreshCw size={24} />
            <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '600' }}>Sync Center</h1>
          </div>
          <button
            onClick={handleRefresh}
            style={{ padding: '8px 16px', background: '#667eea', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <div style={{ padding: '20px', background: 'white', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              {isOnline ? <CheckCircle size={20} style={{ color: '#16a34a' }} /> : <AlertCircle size={20} style={{ color: '#dc2626' }} />}
              <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#6b7280' }}>Status</h3>
            </div>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: '600', color: isOnline ? '#16a34a' : '#dc2626' }}>
              {isOnline ? 'Online' : 'Offline'}
            </p>
          </div>

          <div style={{ padding: '20px', background: 'white', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <Clock size={20} style={{ color: '#f59e0b' }} />
              <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#6b7280' }}>Pending</h3>
            </div>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: '600', color: '#1f2937' }}>
              {pendingOperations || 0}
            </p>
          </div>
        </div>

        <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '24px' }}>
          <h2 style={{ margin: '0 0 16px', fontSize: '18px', fontWeight: '600' }}>Pending Operations</h2>
          
          {loading && (
            <div style={{ textAlign: 'center', padding: '48px', color: '#6b7280' }}>
              <div style={{ width: '40px', height: '40px', border: '3px solid #e5e7eb', borderTopColor: '#667eea', borderRadius: '50%', margin: '0 auto 16px', animation: 'spin 0.8s linear infinite' }}></div>
              <p>Loading operations...</p>
            </div>
          )}

          {!loading && operations.length === 0 && (
            <div style={{ textAlign: 'center', padding: '48px', color: '#6b7280' }}>
              <CheckCircle size={48} style={{ margin: '0 auto 16px', color: '#16a34a' }} />
              <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>All Synced</h3>
              <p style={{ margin: 0 }}>No pending operations. All your data is up to date.</p>
            </div>
          )}

          {!loading && operations.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {operations.map((op, index) => (
                <div key={op.id || index} style={{ padding: '16px', border: '1px solid #e5e7eb', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '500', marginBottom: '4px' }}>
                      {op.operationType === 'create' ? 'Create' : op.operationType === 'update' ? 'Update' : 'Delete'} Report
                    </div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>
                      {new Date(op.timestamp).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ padding: '4px 12px', background: '#fef3c7', color: '#92400e', borderRadius: '12px', fontSize: '12px', fontWeight: '500' }}>
                    Pending
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
