import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FileText } from 'lucide-react';
import EmailComposer from '../components/EmailComposer';
import { connectedAccountService } from '../services/connectedAccountService';
import draftService from '../services/draftService';

const Compose = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const draftIdParam = searchParams.get('draft_id');

  const [accounts, setAccounts] = useState([]);
  const [initialDraft, setInitialDraft] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [draftIdParam]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const accList = await connectedAccountService.getAccounts();
      setAccounts(accList || []);

      if (draftIdParam) {
        const draft = await draftService.getDraft(draftIdParam);
        setInitialDraft(draft);
      }
    } catch (err) {
      console.error('Failed loading compose dependencies:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100%', backgroundColor: 'var(--bg-app)', padding: '24px 20px' }}>
      <div style={{ maxWidth: '1000px', width: '100%', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
              Soạn thư mới
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', margin: '4px 0 0 0' }}>
              Soạn email với sự hỗ trợ của AI và cá nhân hóa theo phong cách Persona.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/drafts')}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              fontSize: '13px',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <FileText size={15} />
            <span>Xem danh sách bản nháp</span>
          </button>
        </div>

        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>
            Đang tải dữ liệu soạn thư...
          </div>
        ) : (
          <EmailComposer
            accounts={accounts}
            initialDraft={initialDraft}
            onDraftSaved={() => {}}
            onSent={() => {
              setTimeout(() => navigate('/drafts'), 1500);
            }}
            onDiscard={() => navigate('/inbox')}
          />
        )}
      </div>
    </div>
  );
};

export default Compose;
