import WorkspaceTitle from '../components/WorkspaceTitle'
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
    <div className="workspace-page">
      <div style={{ width: '100%' }}>
        <div className="workspace-page-hero" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <WorkspaceTitle icon="PenLine" title="Soạn thư mới" description="Viết email và lưu bản nháp để xem lại." />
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
