import React, { useState, useEffect, useCallback } from 'react';
import { Mic, MicOff, Sparkles } from 'lucide-react';
import draftService from '../services/draftService';
import personaService from '../services/personaService';
import SendConfirmModal from './SendConfirmModal';
import AIOptInModal from './AIOptInModal';
import { useAuth } from '../hooks/useAuth';
import { useVoiceDictation } from '../hooks/useVoiceDictation';

const TONE_TO_PERSONA_TONES = {
  formal: ['formal', 'academic'],
  concise: ['concise'],
  exec: ['assertive', 'professional'],
};

const pickPersonaIdForTone = (personaList, preferredTone) => {
  if (!preferredTone || !Array.isArray(personaList) || personaList.length === 0) return '';
  const candidates = TONE_TO_PERSONA_TONES[preferredTone] || [preferredTone];
  const matched = personaList.find((p) => candidates.includes(String(p.tone || '').toLowerCase()));
  return matched ? matched.id : '';
};

const EmailComposer = ({
  initialDraft = null,
  messageId = null,
  accounts = [],
  onDraftSaved = null,
  onSent = null,
  onDiscard = null,
  isInline = false
}) => {
  const { aiProcessingEnabled } = useAuth();
  const [optInModalOpen, setOptInModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    id: initialDraft?.id || null,
    connected_account_id: initialDraft?.connected_account_id || (accounts[0]?.id || ''),
    to_recipients: initialDraft?.to_recipients || '',
    cc_recipients: initialDraft?.cc_recipients || '',
    bcc_recipients: initialDraft?.bcc_recipients || '',
    subject: initialDraft?.subject || '',
    body_plain: initialDraft?.body_plain || '',
    thread_id: initialDraft?.thread_id || null,
    in_reply_to_message_id: initialDraft?.in_reply_to_message_id || null,
    persona_id: initialDraft?.persona_id || '',
    status: initialDraft?.status || 'local_draft',
    gmail_draft_id: initialDraft?.gmail_draft_id || null,
    source: initialDraft?.source || 'compose'
  });

  const [showCc, setShowCc] = useState(Boolean(initialDraft?.cc_recipients));
  const [showBcc, setShowBcc] = useState(Boolean(initialDraft?.bcc_recipients));
  const [userIntent, setUserIntent] = useState(initialDraft?.user_intent || '');
  const [personas, setPersonas] = useState([]);
  const [aiWarnings, setAiWarnings] = useState([]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingGmail, setIsSavingGmail] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  const handleVoiceTranscript = useCallback((spokenText) => {
    setFormData((prev) => {
      const current = prev.body_plain || '';
      const needsSpace = current.length > 0 && !/[\s\n]$/.test(current);
      return {
        ...prev,
        body_plain: `${current}${needsSpace ? ' ' : ''}${spokenText}`,
      };
    });
  }, []);

  const {
    isSupported: isVoiceSupported,
    isListening,
    interimTranscript,
    error: voiceError,
    language: voiceLanguage,
    setLanguage: setVoiceLanguage,
    toggleListening,
    stopListening,
    clearError: clearVoiceError,
  } = useVoiceDictation({ onTranscript: handleVoiceTranscript });

  useEffect(() => {
    fetchPersonas();
  }, []);

  useEffect(() => {
    if (initialDraft) {
      setFormData({
        id: initialDraft.id || null,
        connected_account_id: initialDraft.connected_account_id || (accounts[0]?.id || ''),
        to_recipients: initialDraft.to_recipients || '',
        cc_recipients: initialDraft.cc_recipients || '',
        bcc_recipients: initialDraft.bcc_recipients || '',
        subject: initialDraft.subject || '',
        body_plain: initialDraft.body_plain || '',
        thread_id: initialDraft.thread_id || null,
        in_reply_to_message_id: initialDraft.in_reply_to_message_id || null,
        persona_id: initialDraft.persona_id || '',
        status: initialDraft.status || 'local_draft',
        gmail_draft_id: initialDraft.gmail_draft_id || null,
        source: initialDraft.source || 'compose'
      });
      setUserIntent(initialDraft.user_intent || '');
      if (initialDraft.cc_recipients) setShowCc(true);
      if (initialDraft.bcc_recipients) setShowBcc(true);
    }
  }, [initialDraft, accounts]);

  useEffect(() => {
    if (!initialDraft?.preferred_tone || personas.length === 0) return;
    const toneMatchId = pickPersonaIdForTone(personas, initialDraft.preferred_tone);
    if (toneMatchId) {
      setFormData((prev) => (prev.persona_id ? prev : { ...prev, persona_id: toneMatchId }));
    }
  }, [initialDraft?.preferred_tone, personas]);

  const fetchPersonas = async () => {
    try {
      const data = await personaService.listPersonas();
      const list = data || [];
      setPersonas(list);
      if (!formData.persona_id) {
        const toneMatchId = pickPersonaIdForTone(list, initialDraft?.preferred_tone);
        const defaultP = list.find(p => p.is_default);
        const selectedId = toneMatchId || defaultP?.id;
        if (selectedId) {
          setFormData(prev => ({ ...prev, persona_id: selectedId }));
        }
      }
    } catch (err) {
      console.error('Failed to fetch personas:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleGenerateAiReply = async (customIntentOverride = null) => {
    if (!aiProcessingEnabled) {
      setOptInModalOpen(true);
      return;
    }
    const activeIntent = typeof customIntentOverride === 'string' ? customIntentOverride : userIntent;
    setIsAiLoading(true);
    setStatusMessage({ type: '', text: '' });
    try {
      let res;
      if (messageId) {
        res = await draftService.getSmartReply(messageId, {
          intent: activeIntent || undefined,
          persona_id: formData.persona_id ? Number(formData.persona_id) : undefined,
          language: 'vi'
        });
      } else {
        const intentToUse = activeIntent || formData.subject || 'Viết thư trao đổi công việc chuyên nghiệp';
        res = await draftService.generateAiCompose({
          intent: intentToUse,
          subject: formData.subject || undefined,
          recipient: formData.to_recipients || undefined,
          persona_id: formData.persona_id ? Number(formData.persona_id) : undefined,
          language: 'vi'
        });
      }

      setFormData(prev => ({
        ...prev,
        subject: res.subject || prev.subject,
        body_plain: res.body || prev.body_plain,
      }));

      setAiWarnings(res.warnings || []);
      setStatusMessage({ 
        type: 'success', 
        text: messageId ? 'AI đã tạo nội dung phản hồi thành công!' : 'AI đã hoàn thiện bản nháp thư mới theo yêu cầu!' 
      });
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (err.response?.status === 403 && detail?.code === 'AI_OPT_IN_REQUIRED') {
        setOptInModalOpen(true);
      }
      setStatusMessage({
        type: 'error',
        text: (typeof detail === 'object' ? detail.message : detail) || 'Không thể tạo gợi ý từ AI.'
      });
    } finally {
      setIsAiLoading(false);
    }
  };

  const handlePolishDictatedDraft = async () => {
    if (!aiProcessingEnabled) {
      setOptInModalOpen(true);
      return;
    }
    const rawDraft = (formData.body_plain || '').trim();
    if (!rawDraft) {
      setStatusMessage({ type: 'error', text: 'Hãy đọc hoặc nhập nội dung nháp trước khi nhờ AI trau chuốt.' });
      return;
    }
    if (isListening) stopListening();
    await handleGenerateAiReply(
      `Trau chuốt câu chữ tự nhiên, đúng chính tả và giữ nguyên ý chính cho bản nháp sau:\n${rawDraft}`
    );
  };

  const handleApplyPersonaTemplate = () => {
    const selectedP = personas.find(p => String(p.id) === String(formData.persona_id));
    if (!selectedP) {
      setStatusMessage({ type: 'error', text: 'Vui lòng chọn một Persona trước.' });
      return;
    }
    
    let greeting = selectedP.greeting_style || 'Kính gửi Quý Khách hàng / Đối tác,';
    let closing = selectedP.closing_style || 'Trân trọng cảm ơn,';
    let signature = '';
    let header = '';

    try {
      const parsed = JSON.parse(selectedP.description);
      if (parsed && parsed.blocks) {
        const headerBlock = parsed.blocks.find(b => b.type === 'header' && b.enabled);
        if (headerBlock && headerBlock.companyName) {
          header = `[${headerBlock.companyName.toUpperCase()}]\n${headerBlock.tagline ? headerBlock.tagline + '\n' : ''}`;
        }
        const sigBlock = parsed.blocks.find(b => b.type === 'signature' && b.enabled);
        if (sigBlock) {
          signature = `\n\n--\n${sigBlock.senderName || ''}\n${sigBlock.senderTitle || ''}\nHotline: ${sigBlock.senderPhone || ''}\nEmail: ${sigBlock.senderEmail || ''}`;
        }
      }
    } catch {
      // plain text
    }

    const currentBody = formData.body_plain || 'Nội dung trao đổi công việc...';
    const formatted = `${header ? header + '\n' : ''}${greeting}\n\n${currentBody}\n\n${closing}${signature}`;
    setFormData(prev => ({ ...prev, body_plain: formatted }));
    setStatusMessage({ type: 'success', text: `Đã áp dụng form & chữ ký thương hiệu của ${selectedP.name}!` });
  };

  const handleSaveDraft = async () => {
    if (!formData.connected_account_id) {
      setStatusMessage({ type: 'error', text: 'Vui lòng chọn tài khoản gửi.' });
      return;
    }
    if (!formData.to_recipients && !formData.subject) {
      setStatusMessage({ type: 'error', text: 'Bản nháp cần ít nhất người nhận hoặc tiêu đề.' });
      return;
    }

    setIsSaving(true);
    setStatusMessage({ type: '', text: '' });
    try {
      let saved;
      if (formData.id) {
        saved = await draftService.updateDraft(formData.id, {
          to_recipients: formData.to_recipients,
          cc_recipients: formData.cc_recipients || null,
          bcc_recipients: formData.bcc_recipients || null,
          subject: formData.subject,
          body_plain: formData.body_plain,
          persona_id: formData.persona_id ? Number(formData.persona_id) : null
        });
      } else {
        saved = await draftService.createDraft({
          connected_account_id: Number(formData.connected_account_id),
          to_recipients: formData.to_recipients,
          cc_recipients: formData.cc_recipients || null,
          bcc_recipients: formData.bcc_recipients || null,
          subject: formData.subject,
          body_plain: formData.body_plain,
          in_reply_to_message_id: formData.in_reply_to_message_id,
          thread_id: formData.thread_id,
          persona_id: formData.persona_id ? Number(formData.persona_id) : null,
          source: formData.source || 'compose'
        });
      }

      setFormData(prev => ({
        ...prev,
        id: saved.id,
        status: saved.status,
        gmail_draft_id: saved.gmail_draft_id
      }));

      setStatusMessage({ type: 'success', text: 'Đã lưu bản nháp vào hệ thống!' });
      if (onDraftSaved) onDraftSaved(saved);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.response?.data?.detail || 'Lỗi khi lưu bản nháp.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveToGmail = async () => {
    setIsSavingGmail(true);
    setStatusMessage({ type: '', text: '' });
    try {
      let draftId = formData.id;
      if (!draftId) {
        // Save locally first
        const saved = await draftService.createDraft({
          connected_account_id: Number(formData.connected_account_id),
          to_recipients: formData.to_recipients,
          cc_recipients: formData.cc_recipients || null,
          bcc_recipients: formData.bcc_recipients || null,
          subject: formData.subject,
          body_plain: formData.body_plain,
          in_reply_to_message_id: formData.in_reply_to_message_id,
          thread_id: formData.thread_id,
          persona_id: formData.persona_id ? Number(formData.persona_id) : null,
          source: formData.source || 'compose'
        });
        draftId = saved.id;
        setFormData(prev => ({ ...prev, id: draftId }));
      } else {
        // Update first
        await draftService.updateDraft(draftId, {
          to_recipients: formData.to_recipients,
          cc_recipients: formData.cc_recipients || null,
          bcc_recipients: formData.bcc_recipients || null,
          subject: formData.subject,
          body_plain: formData.body_plain,
          persona_id: formData.persona_id ? Number(formData.persona_id) : null
        });
      }

      const synced = await draftService.saveToGmail(draftId);
      setFormData(prev => ({
        ...prev,
        status: synced.status,
        gmail_draft_id: synced.gmail_draft_id
      }));
      setStatusMessage({ type: 'success', text: 'Đã đồng bộ thành công lên Gmail Drafts!' });
    } catch (err) {
      const detail = err.response?.data?.detail || 'Không thể đồng bộ lên Gmail.';
      setStatusMessage({ type: 'error', text: detail });
    } finally {
      setIsSavingGmail(false);
    }
  };

  const handleOpenSendConfirm = () => {
    if (isListening) stopListening();
    if (!formData.to_recipients?.trim()) {
      setStatusMessage({ type: 'error', text: 'Vui lòng nhập địa chỉ người nhận (To).' });
      return;
    }
    if (!formData.subject?.trim()) {
      setStatusMessage({ type: 'error', text: 'Vui lòng nhập tiêu đề email.' });
      return;
    }
    setShowConfirmModal(true);
  };

  const handleConfirmSend = async () => {
    setIsSending(true);
    try {
      let draftId = formData.id;
      if (!draftId) {
        const saved = await draftService.createDraft({
          connected_account_id: Number(formData.connected_account_id),
          to_recipients: formData.to_recipients,
          cc_recipients: formData.cc_recipients || null,
          bcc_recipients: formData.bcc_recipients || null,
          subject: formData.subject,
          body_plain: formData.body_plain,
          in_reply_to_message_id: formData.in_reply_to_message_id,
          thread_id: formData.thread_id,
          persona_id: formData.persona_id ? Number(formData.persona_id) : null,
          source: formData.source || 'compose'
        });
        draftId = saved.id;
      } else {
        await draftService.updateDraft(draftId, {
          to_recipients: formData.to_recipients,
          cc_recipients: formData.cc_recipients || null,
          bcc_recipients: formData.bcc_recipients || null,
          subject: formData.subject,
          body_plain: formData.body_plain,
          persona_id: formData.persona_id ? Number(formData.persona_id) : null
        });
      }

      const res = await draftService.sendDraft(draftId, true);
      setShowConfirmModal(false);
      setStatusMessage({ type: 'success', text: `Email đã được gửi thành công! (ID: ${res.sent_message_id})` });
      setFormData(prev => ({ ...prev, status: 'sent' }));
      if (onSent) onSent(res);
    } catch (err) {
      setShowConfirmModal(false);
      const detail = err.response?.data?.detail;
      const outcomeUnknown = detail?.code === 'GMAIL_SEND_OUTCOME_UNKNOWN';
      if (outcomeUnknown) {
        setFormData(prev => ({ ...prev, status: 'delivery_unknown' }));
      }
      setStatusMessage({
        type: 'error',
        text: (typeof detail === 'string' ? detail : detail?.message) || 'Không thể gửi email qua Gmail API.'
      });
    } finally {
      setIsSending(false);
    }
  };

  const selectedAccount = accounts.find(a => String(a.id) === String(formData.connected_account_id));
  const senderDisplay = selectedAccount ? `${selectedAccount.email_address} (${selectedAccount.account_name || 'Gmail'})` : '';
  const deliveryUnknown = formData.status === 'delivery_unknown';

  const getStatusBadge = () => {
    switch (formData.status) {
      case 'sent':
        return <span style={{ backgroundColor: '#dcfce7', color: '#166534', padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 600 }}>SENT</span>;
      case 'gmail_draft':
        return <span style={{ backgroundColor: '#fef3c7', color: '#92400e', padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 600 }}>GMAIL DRAFT</span>;
      case 'delivery_unknown':
        return <span style={{ backgroundColor: '#ffedd5', color: '#9a3412', padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 600 }}>CHECK GMAIL SENT</span>;
      default:
        return <span style={{ backgroundColor: '#f1f5f9', color: '#475569', padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 600 }}>LOCAL DRAFT</span>;
    }
  };

  return (
    <div style={{
      backgroundColor: '#ffffff',
      borderRadius: isInline ? '12px' : '16px',
      border: '1px solid #e2e8f0',
      boxShadow: isInline ? '0 4px 6px -1px rgba(0, 0, 0, 0.05)' : '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
      overflow: 'hidden',
      transition: 'all 0.2s'
    }}>
      {/* Header ribbon */}
      <div style={{
        padding: '14px 20px',
        backgroundColor: '#f8fafc',
        borderBottom: '1px solid #e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '18px' }}>✏️</span>
          <span style={{ fontWeight: 600, fontSize: '15px', color: '#1e293b' }}>
            {formData.source === 'reply' ? 'Trả lời Email' : formData.source === 'forward' ? 'Chuyển tiếp Email' : 'Soạn thư mới'}
          </span>
          {getStatusBadge()}
        </div>
        {onDiscard && (
          <button
            type="button"
            onClick={() => {
              stopListening();
              onDiscard();
            }}
            style={{
              background: 'none',
              border: 'none',
              color: '#94a3b8',
              fontSize: '18px',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Status banner */}
      {statusMessage.text && (
        <div style={{
          padding: '10px 20px',
          backgroundColor: statusMessage.type === 'error' ? '#fef2f2' : '#f0fdf4',
          color: statusMessage.type === 'error' ? '#991b1b' : '#166534',
          fontSize: '13px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span>{statusMessage.text}</span>
          <button
            type="button"
            onClick={() => setStatusMessage({ type: '', text: '' })}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* AI Warnings Banner */}
      {aiWarnings.length > 0 && (
        <div style={{
          padding: '12px 20px',
          backgroundColor: '#fffbeb',
          borderBottom: '1px solid #fde68a',
          fontSize: '13px',
          color: '#92400e'
        }}>
          <div style={{ fontWeight: 600, marginBottom: '4px' }}>⚠️ Cảnh báo an toàn từ AI:</div>
          <ul style={{ margin: 0, paddingLeft: '20px' }}>
            {aiWarnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Composer fields */}
      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* From Account */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <label style={{ width: '80px', fontSize: '13px', fontWeight: 600, color: '#64748b' }}>Từ:</label>
          <select
            name="connected_account_id"
            value={formData.connected_account_id}
            onChange={handleInputChange}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '13px',
              backgroundColor: '#ffffff'
            }}
          >
            {accounts.map(acc => (
              <option key={acc.id} value={acc.id}>
                {acc.email_address} ({acc.account_name || 'Gmail'}) {acc.is_default ? '⭐ Mặc định' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* To recipients */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <label style={{ width: '80px', fontSize: '13px', fontWeight: 600, color: '#64748b' }}>Đến:</label>
          <div style={{ flex: 1, display: 'flex', gap: '8px' }}>
            <input
              type="text"
              name="to_recipients"
              value={formData.to_recipients}
              onChange={handleInputChange}
              placeholder="recipient@example.com"
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '13px'
              }}
            />
            <div style={{ display: 'flex', gap: '4px' }}>
              {!showCc && (
                <button
                  type="button"
                  onClick={() => setShowCc(true)}
                  style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '12px', cursor: 'pointer', fontWeight: 500 }}
                >
                  Cc
                </button>
              )}
              {!showBcc && (
                <button
                  type="button"
                  onClick={() => setShowBcc(true)}
                  style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '12px', cursor: 'pointer', fontWeight: 500 }}
                >
                  Bcc
                </button>
              )}
            </div>
          </div>
        </div>

        {/* CC */}
        {showCc && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <label style={{ width: '80px', fontSize: '13px', fontWeight: 600, color: '#64748b' }}>Cc:</label>
            <input
              type="text"
              name="cc_recipients"
              value={formData.cc_recipients}
              onChange={handleInputChange}
              placeholder="cc@example.com"
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '13px'
              }}
            />
          </div>
        )}

        {/* BCC */}
        {showBcc && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <label style={{ width: '80px', fontSize: '13px', fontWeight: 600, color: '#64748b' }}>Bcc:</label>
            <input
              type="text"
              name="bcc_recipients"
              value={formData.bcc_recipients}
              onChange={handleInputChange}
              placeholder="bcc@example.com"
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '13px'
              }}
            />
          </div>
        )}

        {/* Subject */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <label style={{ width: '80px', fontSize: '13px', fontWeight: 600, color: '#64748b' }}>Tiêu đề:</label>
          <input
            type="text"
            name="subject"
            value={formData.subject}
            onChange={handleInputChange}
            placeholder="Tiêu đề thư..."
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '13px',
              fontWeight: 500
            }}
          />
        </div>

        {/* AI Smart Reply & Drafting Assistant Strip (Apple Glass Style) */}
        <div style={{
          backgroundColor: 'var(--bg-surface-subtle)',
          borderRadius: '12px',
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          border: '1px solid var(--glass-border-subtle)',
          boxShadow: 'var(--shadow-xs)',
        }}>
          {/* Top row: Persona & Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '15px' }}>✨</span>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {messageId ? 'Trợ lý AI Smart Reply' : 'Trợ lý AI Soạn Thảo'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              {/* Persona Selector */}
              <select
                name="persona_id"
                value={formData.persona_id}
                onChange={handleInputChange}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-full)',
                  border: '1px solid var(--border-default)',
                  fontSize: '12px',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontWeight: 500,
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                <option value="">(Chọn Persona / Phong cách)</option>
                {personas.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.tone}) {p.is_default ? '⭐' : ''}
                  </option>
                ))}
              </select>

              {formData.persona_id && (
                <button
                  type="button"
                  onClick={handleApplyPersonaTemplate}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-full)',
                    border: '1px solid var(--accent-border)',
                    backgroundColor: 'var(--accent-subtle)',
                    color: 'var(--accent-primary)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    transition: 'all var(--transition-fast)',
                  }}
                  title="Chèn cấu trúc form, lời chào và chữ ký thương hiệu của Persona này vào thư"
                >
                  🎨 Áp dụng Chữ ký & Form
                </button>
              )}

              <button
                type="button"
                onClick={() => handleGenerateAiReply()}
                disabled={isAiLoading}
                style={{
                  padding: '6px 16px',
                  borderRadius: 'var(--radius-full)',
                  border: 'none',
                  background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-hover) 100%)',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: isAiLoading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 8px var(--accent-glow)',
                  transition: 'all var(--transition-fast)',
                }}
              >
                {!aiProcessingEnabled
                  ? '🔒 Bật AI để gợi ý thư'
                  : isAiLoading
                  ? 'Đang viết...'
                  : messageId
                  ? '✨ Viết AI Reply'
                  : '✨ Viết AI Draft'}
              </button>
            </div>
          </div>

          {/* User Intent Input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <input
              type="text"
              value={userIntent}
              onChange={(e) => setUserIntent(e.target.value)}
              placeholder={messageId 
                ? "Nhập ý định phản hồi (ví dụ: Đồng ý nhưng xin dời deadline sang thứ Hai)..."
                : "Nhập mục đích email (ví dụ: Viết thư gửi đối tác xin báo giá phần mềm)..."}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-default)',
                fontSize: '12.5px',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />

            {/* Quick Intent Chips */}
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-dim)', fontWeight: 600 }}>Gợi ý nhanh:</span>
              {(messageId ? [
                'Đồng ý với đề xuất và tiến độ',
                'Xin dời deadline sang tuần sau',
                'Đã nhận thông tin & đang xử lý',
                'Từ chối lịch sự do trùng lịch',
                'Yêu cầu gửi thêm tài liệu chi tiết',
              ] : [
                'Gửi báo cáo tiến độ công việc',
                'Thư mời tham dự cuộc họp',
                'Gửi báo giá & đề xuất hợp tác',
                'Đơn xin nghỉ phép ngắn ngày',
              ]).map((chipText, cIdx) => (
                <button
                  key={cIdx}
                  type="button"
                  onClick={() => setUserIntent(chipText)}
                  style={{
                    padding: '3px 10px',
                    borderRadius: 'var(--radius-full)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: userIntent === chipText ? 'var(--accent-subtle)' : 'var(--bg-surface)',
                    color: userIntent === chipText ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)',
                  }}
                  onMouseEnter={(e) => {
                    if (userIntent !== chipText) e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)'
                  }}
                  onMouseLeave={(e) => {
                    if (userIntent !== chipText) e.currentTarget.style.backgroundColor = 'var(--bg-surface)'
                  }}
                >
                  {chipText}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Voice-to-Mail Dictation Strip + Body TextArea */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            padding: '8px 12px',
            borderRadius: '8px',
            backgroundColor: 'var(--bg-surface-subtle)',
            border: '1px solid var(--border-subtle)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  clearVoiceError();
                  toggleListening();
                }}
                disabled={!isVoiceSupported || formData.status === 'sent'}
                style={{
                  padding: '6px 12px',
                  borderRadius: '999px',
                  border: isListening ? '1px solid var(--danger)' : '1px solid var(--border-default)',
                  backgroundColor: isListening ? 'var(--danger-bg)' : 'var(--bg-surface)',
                  color: isListening ? 'var(--danger)' : 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: (!isVoiceSupported || formData.status === 'sent') ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
                title={isVoiceSupported ? 'Chuyển giọng nói thành bản nháp văn bản (không tự gửi)' : 'Trình duyệt không hỗ trợ Web Speech API'}
              >
                {isListening ? <MicOff size={14} /> : <Mic size={14} />}
                <span>{isListening ? 'Dừng ghi âm' : 'Đọc thành nháp (Voice-to-Mail)'}</span>
              </button>

              <select
                aria-label="Ngôn ngữ nhận diện giọng nói"
                value={voiceLanguage}
                disabled={isListening || !isVoiceSupported}
                onChange={(e) => setVoiceLanguage(e.target.value)}
                style={{
                  padding: '5px 8px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-default)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                  fontSize: '11.5px',
                }}
              >
                <option value="vi-VN">Tiếng Việt (vi-VN)</option>
                <option value="en-US">English (en-US)</option>
              </select>

              <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                {!isVoiceSupported
                  ? 'Trình duyệt chưa hỗ trợ thu âm giọng nói (khuyến nghị Chrome/Edge).'
                  : isListening
                  ? 'Đang nghe… Văn bản chỉ lưu thành bản nháp để bạn tự kiểm tra.'
                  : 'Chỉ ghi âm khi bạn bấm nút; không tự động gửi thư.'}
              </span>
            </div>

            <button
              type="button"
              onClick={handlePolishDictatedDraft}
              disabled={isAiLoading || formData.status === 'sent'}
              style={{
                padding: '5px 11px',
                borderRadius: '999px',
                border: '1px solid var(--accent-border)',
                backgroundColor: 'var(--accent-subtle)',
                color: 'var(--accent-primary)',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: (isAiLoading || formData.status === 'sent') ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
              title="Chỉ chạy khi AI Opt-in đã bật; trả về bản nháp để bạn duyệt"
            >
              <Sparkles size={12} />
              <span>{aiProcessingEnabled ? 'Trau chuốt nháp bằng AI' : 'Bật AI để trau chuốt nháp'}</span>
            </button>
          </div>

          {interimTranscript && (
            <div style={{
              fontSize: '12px',
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--accent-subtle)',
              border: '1px dashed var(--accent-border)',
              borderRadius: '6px',
              padding: '6px 10px',
            }}>
              <strong>Đang nhận diện:</strong> {interimTranscript}
            </div>
          )}

          {voiceError && (
            <div role="alert" style={{
              fontSize: '12px',
              color: 'var(--danger-text)',
              backgroundColor: 'var(--danger-bg)',
              border: '1px solid var(--danger-border)',
              borderRadius: '6px',
              padding: '6px 10px',
            }}>
              {voiceError}
            </div>
          )}

          <textarea
            name="body_plain"
            value={formData.body_plain}
            onChange={handleInputChange}
            rows={isInline ? 8 : 14}
            placeholder="Nội dung thư..."
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '13px',
              lineHeight: '1.6',
              resize: 'vertical',
              boxSizing: 'border-box',
              fontFamily: 'inherit'
            }}
          />
        </div>

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          paddingTop: '8px'
        }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={isSaving || formData.status === 'sent'}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#475569',
                fontSize: '13px',
                fontWeight: 500,
                cursor: (isSaving || formData.status === 'sent') ? 'not-allowed' : 'pointer'
              }}
            >
              {isSaving ? 'Đang lưu...' : '💾 Lưu nháp'}
            </button>

            <button
              type="button"
              onClick={handleSaveToGmail}
              disabled={isSavingGmail || formData.status === 'sent' || deliveryUnknown}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: '1px solid #ea580c',
                backgroundColor: '#fff7ed',
                color: '#c2410c',
                fontSize: '13px',
                fontWeight: 600,
                cursor: (isSavingGmail || formData.status === 'sent' || deliveryUnknown) ? 'not-allowed' : 'pointer'
              }}
            >
              {isSavingGmail ? 'Đang đồng bộ...' : '📥 Lưu lên Gmail'}
            </button>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={handleOpenSendConfirm}
              disabled={isSending || formData.status === 'sent' || deliveryUnknown}
              style={{
                padding: '9px 22px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: formData.status === 'sent' || deliveryUnknown ? '#94a3b8' : '#2563eb',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 600,
                cursor: (isSending || formData.status === 'sent' || deliveryUnknown) ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: formData.status === 'sent' || deliveryUnknown ? 'none' : '0 4px 6px -1px rgba(37, 99, 235, 0.2)'
              }}
            >
              🚀 {formData.status === 'sent' ? 'Đã gửi' : deliveryUnknown ? 'Kiểm tra Gmail Đã gửi' : 'Gửi Email'}
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <SendConfirmModal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={handleConfirmSend}
        fromEmail={senderDisplay}
        toEmail={formData.to_recipients}
        subject={formData.subject}
        isSending={isSending}
      />
      <AIOptInModal
        isOpen={optInModalOpen}
        onClose={() => setOptInModalOpen(false)}
      />
    </div>
  );
};

export default EmailComposer;
