import React from 'react';

const SendConfirmModal = ({ isOpen, onClose, onConfirm, fromEmail, toEmail, subject, isSending }) => {
  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      backdropFilter: 'blur(3px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      animation: 'fadeIn 0.2s ease-out'
    }}>
      <div style={{
        background: '#ffffff',
        borderRadius: '16px',
        padding: '28px',
        maxWidth: '520px',
        width: '90%',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        border: '1px solid #e2e8f0'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '50%',
            backgroundColor: '#fee2e2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#dc2626',
            fontSize: '20px'
          }}>
            ✉️
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#1e293b' }}>
              Xác nhận gửi email
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748b' }}>
              Vui lòng kiểm tra kỹ thông tin người nhận trước khi gửi.
            </p>
          </div>
        </div>

        <div style={{
          backgroundColor: '#f8fafc',
          borderRadius: '10px',
          padding: '16px',
          marginBottom: '20px',
          border: '1px solid #e2e8f0',
          fontSize: '14px'
        }}>
          <div style={{ marginBottom: '10px' }}>
            <span style={{ fontWeight: 600, color: '#475569', display: 'inline-block', width: '70px' }}>Từ:</span>
            <span style={{ color: '#0f172a', fontWeight: 500 }}>{fromEmail || 'Tài khoản mặc định'}</span>
          </div>
          <div style={{ marginBottom: '10px' }}>
            <span style={{ fontWeight: 600, color: '#475569', display: 'inline-block', width: '70px' }}>Đến:</span>
            <span style={{ color: '#2563eb', fontWeight: 500 }}>{toEmail || '(Chưa nhập)'}</span>
          </div>
          <div>
            <span style={{ fontWeight: 600, color: '#475569', display: 'inline-block', width: '70px' }}>Tiêu đề:</span>
            <span style={{ color: '#0f172a', fontWeight: 500 }}>{subject || '(Không có tiêu đề)'}</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
          <button
            type="button"
            onClick={onClose}
            disabled={isSending}
            style={{
              padding: '10px 18px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: '14px',
              fontWeight: 500,
              cursor: isSending ? 'not-allowed' : 'pointer'
            }}
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSending}
            style={{
              padding: '10px 22px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              fontSize: '14px',
              fontWeight: 600,
              cursor: isSending ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 6px -1px rgba(37, 99, 235, 0.2)'
            }}
          >
            {isSending ? 'Đang gửi...' : 'Gửi email ngay'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SendConfirmModal;
