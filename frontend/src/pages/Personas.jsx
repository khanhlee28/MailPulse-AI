import React, { useState, useEffect } from 'react'
import {
  Sparkles,
  Plus,
  Edit3,
  Trash2,
  Star,
  Check,
  AlertCircle,
  GripVertical,
  Eye,
  Palette,
  Layers,
  Building,
  User,
  Mail,
  Globe,
  Phone,
  Layout,
  ExternalLink,
  ChevronDown,
  CheckCircle2,
  X
} from 'lucide-react'
import personaService from '../services/personaService'

// Color palettes for brand styling
const COLOR_PRESETS = [
  { id: 'sapphire', name: 'Corporate Sapphire', primary: '#2563eb', secondary: '#3b82f6', bgLight: '#eff6ff' },
  { id: 'purple', name: 'Electric Violet', primary: '#7c3aed', secondary: '#8b5cf6', bgLight: '#f5f3ff' },
  { id: 'emerald', name: 'Tech Emerald', primary: '#059669', secondary: '#10b981', bgLight: '#ecfdf5' },
  { id: 'amber', name: 'Executive Gold', primary: '#d97706', secondary: '#f59e0b', bgLight: '#fffbeb' },
  { id: 'rose', name: 'Ruby Crimson', primary: '#e11d48', secondary: '#f43f5e', bgLight: '#fff1f2' },
  { id: 'cyan', name: 'Cyber Cyan', primary: '#0891b2', secondary: '#06b6d4', bgLight: '#ecfeff' },
  { id: 'obsidian', name: 'Midnight Slate', primary: '#334155', secondary: '#475569', bgLight: '#f8fafc' },
]

// Background styles for custom email canvases
const BG_STYLES = [
  {
    id: 'gradient_corporate',
    name: 'Gradient Doanh Nghiệp',
    preview: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
    emailBg: 'linear-gradient(135deg, #f8fafc 0%, #edf2f7 100%)',
    cardBorder: '1px solid rgba(226, 232, 240, 0.8)',
    desc: 'Sạch sẽ, chuẩn chỉ cho thư kinh doanh và đối tác',
  },
  {
    id: 'dark_glass',
    name: 'Dark Glassmorphism',
    preview: 'linear-gradient(135deg, #090d16 0%, #1e1b4b 100%)',
    emailBg: '#0f172a',
    cardBorder: '1px solid rgba(99, 102, 241, 0.3)',
    desc: 'Hiện đại, sang trọng phong cách công nghệ cao',
  },
  {
    id: 'minimal_white',
    name: 'Executive Minimalist',
    preview: 'linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%)',
    emailBg: '#ffffff',
    cardBorder: '1px solid #e2e8f0',
    desc: 'Tối giản, trang nhã chuẩn giao tiếp quốc tế',
  },
  {
    id: 'bordered_luxury',
    name: 'Khung Viền Cao Cấp',
    preview: 'linear-gradient(135deg, #18181b 0%, #27272a 100%)',
    emailBg: '#fafafa',
    cardBorder: '2px solid #3b82f6',
    desc: 'Viền màu thương hiệu nổi bật, chuyên nghiệp',
  },
]

// Default form layout blocks for Drag & Drop
const DEFAULT_BLOCKS = [
  {
    id: 'block_header',
    type: 'header',
    label: 'Logo & Tiêu Đề Công Ty (Header)',
    enabled: true,
    companyName: 'Tập đoàn Công nghệ MailPulse',
    tagline: 'Chuyển đổi số & Tối ưu hóa Email thông minh',
  },
  {
    id: 'block_greeting',
    type: 'greeting',
    label: 'Lời Chào Hỏi (Salutation)',
    enabled: true,
    content: 'Kính gửi Quý Khách hàng / Đối tác,',
  },
  {
    id: 'block_body',
    type: 'body',
    label: 'Thân Bài Chính (AI Generated Body)',
    enabled: true,
    placeholder: '[Nội dung email sẽ được AI MailPulse tạo tự động theo mục đích và ngữ cảnh của bạn]',
  },
  {
    id: 'block_cta',
    type: 'cta',
    label: 'Nút Kêu Gọi Hành Động (CTA Button)',
    enabled: true,
    buttonText: 'Truy cập Hệ Thống / Xác Nhận',
    buttonUrl: 'https://mailpulse.ai/portal',
  },
  {
    id: 'block_signature',
    type: 'signature',
    label: 'Thẻ Chữ Ký Riêng (Signature Card)',
    enabled: true,
    senderName: 'Lê Ngọc Khánh',
    senderTitle: 'Trưởng nhóm Phát triển Hệ thống',
    senderPhone: '0905 123 456',
    senderEmail: 'khanhlnq.25it@vku.udn.vn',
  },
  {
    id: 'block_footer',
    type: 'footer',
    label: 'Chân Trang & Pháp Lý (Footer)',
    enabled: true,
    content: 'Email này được gửi bảo mật bởi MailPulse AI. Vui lòng không chia sẻ cho bên thứ ba.',
  },
]

export default function Personas() {
  const [personas, setPersonas] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [editingId, setEditingId] = useState(null)

  // Drag and Drop state for form blocks
  const [blocks, setBlocks] = useState(DEFAULT_BLOCKS)
  const [draggedBlockIndex, setDraggedBlockIndex] = useState(null)
  const [dragOverBlockIndex, setDragOverBlockIndex] = useState(null)

  // Drag and Drop state for Personas list reordering
  const [draggedPersonaIndex, setDraggedPersonaIndex] = useState(null)

  // Custom Form & Style State
  const [formData, setFormData] = useState({
    name: '',
    descriptionText: '',
    tone: 'professional',
    language: 'vi',
    greeting_style: '',
    closing_style: '',
    is_default: false,
    brandColor: '#2563eb',
    backgroundStyle: 'gradient_corporate',
    customHex: '',
  })

  // Live preview active tab: 'preview' or 'code'
  const [previewTab, setPreviewTab] = useState('preview')

  useEffect(() => {
    fetchPersonas()
  }, [])

  const parsePersonaDescription = (rawDesc) => {
    if (!rawDesc) return { summary: '', brandColor: '#2563eb', backgroundStyle: 'gradient_corporate', blocks: DEFAULT_BLOCKS }
    try {
      const parsed = JSON.parse(rawDesc)
      if (parsed && typeof parsed === 'object') {
        return {
          summary: parsed.summary || '',
          brandColor: parsed.brandColor || '#2563eb',
          backgroundStyle: parsed.backgroundStyle || 'gradient_corporate',
          blocks: Array.isArray(parsed.blocks) && parsed.blocks.length > 0 ? parsed.blocks : DEFAULT_BLOCKS,
        }
      }
    } catch {
      // It's a plain text description
    }
    return {
      summary: rawDesc,
      brandColor: '#2563eb',
      backgroundStyle: 'gradient_corporate',
      blocks: DEFAULT_BLOCKS,
    }
  }

  const fetchPersonas = async () => {
    setIsLoading(true)
    setErrorMessage('')
    try {
      const data = await personaService.listPersonas()
      setPersonas(data || [])
    } catch (err) {
      setErrorMessage(err.response?.data?.detail || 'Không thể tải danh sách Persona.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenCreate = () => {
    setEditingId(null)
    setBlocks(JSON.parse(JSON.stringify(DEFAULT_BLOCKS)))
    setFormData({
      name: '',
      descriptionText: 'Mẫu thư nhận diện chuẩn công ty với giao diện độc quyền.',
      tone: 'professional',
      language: 'vi',
      greeting_style: 'Kính gửi Quý Khách hàng / Đối tác,',
      closing_style: 'Trân trọng cảm ơn,\nLê Ngọc Khánh - MailPulse AI',
      is_default: false,
      brandColor: '#2563eb',
      backgroundStyle: 'gradient_corporate',
      customHex: '',
    })
    setIsEditing(true)
  }

  const handleOpenEdit = (p) => {
    setEditingId(p.id)
    const { summary, brandColor, backgroundStyle, blocks: pBlocks } = parsePersonaDescription(p.description)
    setBlocks(JSON.parse(JSON.stringify(pBlocks)))
    setFormData({
      name: p.name,
      descriptionText: summary,
      tone: p.tone || 'professional',
      language: p.language || 'vi',
      greeting_style: p.greeting_style || 'Kính gửi Anh/Chị,',
      closing_style: p.closing_style || 'Trân trọng cảm ơn,',
      is_default: p.is_default || false,
      brandColor: brandColor,
      backgroundStyle: backgroundStyle,
      customHex: brandColor,
    })
    setIsEditing(true)
  }

  // Drag and Drop Handlers for Form Blocks
  const handleDragStartBlock = (index) => {
    setDraggedBlockIndex(index)
  }

  const handleDragOverBlock = (e, index) => {
    e.preventDefault()
    if (dragOverBlockIndex !== index) {
      setDragOverBlockIndex(index)
    }
  }

  const handleDropBlock = (dropIndex) => {
    if (draggedBlockIndex === null || draggedBlockIndex === dropIndex) {
      setDraggedBlockIndex(null)
      setDragOverBlockIndex(null)
      return
    }
    const updated = [...blocks]
    const [moved] = updated.splice(draggedBlockIndex, 1)
    updated.splice(dropIndex, 0, moved)
    setBlocks(updated)
    setDraggedBlockIndex(null)
    setDragOverBlockIndex(null)
  }

  const handleToggleBlock = (blockId) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, enabled: !b.enabled } : b))
    )
  }

  const handleUpdateBlockField = (blockId, field, value) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, [field]: value } : b))
    )
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      alert('Vui lòng nhập tên Phong cách / Persona!')
      return
    }

    // Pack rich style data into description JSON
    const packedDescription = JSON.stringify({
      summary: formData.descriptionText.trim(),
      brandColor: formData.brandColor,
      backgroundStyle: formData.backgroundStyle,
      blocks: blocks,
    })

    const payload = {
      name: formData.name.trim(),
      description: packedDescription,
      tone: formData.tone,
      language: formData.language,
      greeting_style: formData.greeting_style,
      closing_style: formData.closing_style,
      is_default: formData.is_default,
    }

    try {
      if (editingId) {
        await personaService.updatePersona(editingId, payload)
      } else {
        await personaService.createPersona(payload)
      }
      setIsEditing(false)
      fetchPersonas()
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi lưu Persona.')
    }
  }

  const handleSetDefault = async (id) => {
    try {
      await personaService.setDefaultPersona(id)
      fetchPersonas()
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi đặt Persona mặc định.')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa Phong cách Persona này?')) return
    try {
      await personaService.deletePersona(id)
      fetchPersonas()
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi xóa Persona.')
    }
  }

  // Get active background metadata
  const currentBgMeta = BG_STYLES.find((b) => b.id === formData.backgroundStyle) || BG_STYLES[0]

  return (
    <div style={{ flex: 1, padding: '32px 28px', maxWidth: '1280px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
      
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '28px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1
              style={{
                fontSize: '24px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: 0,
                letterSpacing: '-0.02em',
              }}
            >
              Cài đặt Phong cách & Form Doanh Nghiệp (Personas Studio)
            </h1>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                padding: '3px 8px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #6366f1 0%, #ec4899 100%)',
                color: '#fff',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              VIP Drag & Drop
            </span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', margin: '6px 0 0 0' }}>
            Thiết kế form email riêng, chọn bảng màu thương hiệu công ty và kéo-thả các khối nội dung cho AI Smart Reply & Soạn thư.
          </p>
        </div>

        {!isEditing && (
          <button
            onClick={handleOpenCreate}
            style={{
              padding: '10px 20px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-text)',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px rgba(79, 70, 229, 0.35)',
              transition: 'transform 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
          >
            <Plus size={16} />
            + Tạo Form & Style Mới
          </button>
        )}
      </div>

      {errorMessage && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'rgba(239, 68, 68, 0.12)',
            color: '#ef4444',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '24px',
            fontSize: '13.5px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <AlertCircle size={16} />
          {errorMessage}
        </div>
      )}

      {/* ======================================================== */}
      {/* INTERACTIVE VIP DRAG & DROP STUDIO BUILDER (INLINE FORM)  */}
      {/* ======================================================== */}
      {isEditing && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '16px',
            border: '1px solid var(--border-default)',
            padding: '28px',
            marginBottom: '36px',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px', borderBottom: '1px solid var(--border-subtle)', pb: '16px', paddingBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: formData.brandColor, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                <Palette size={20} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {editingId ? 'Chỉnh Sửa Form & Style Công Ty' : 'Thiết Kế Form & Style Riêng (Drag & Drop)'}
                </h2>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Tùy chỉnh nền, chọn bảng màu thương hiệu và kéo thả bố cục các phần
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsEditing(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '8px',
              }}
            >
              <X size={20} />
            </button>
          </div>

          {/* 2-COLUMN STUDIO LAYOUT: Left = Customizer, Right = Live Email Preview */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 0.85fr', gap: '28px', alignItems: 'start' }}>
            
            {/* LEFT COLUMN: CUSTOMIZER CONTROLS */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              
              {/* SECTION 1: BASIC INFORMATION */}
              <div style={{ background: 'var(--bg-surface-subtle)', padding: '18px', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 600, margin: '0 0 14px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>🏷️</span> Thông Tin Phong Cách / Doanh Nghiệp
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                      Tên Phong Cách / Công Ty *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Ví dụ: Techcorp Enterprise, Viện Nghiên Cứu..."
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-default)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        fontSize: '13px',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                      Ngữ Điệu Trợ Lý AI (Tone)
                    </label>
                    <select
                      value={formData.tone}
                      onChange={(e) => setFormData({ ...formData, tone: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-default)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        fontSize: '13px',
                        boxSizing: 'border-box',
                      }}
                    >
                      <option value="professional">💼 Chuyên nghiệp (Professional / Business)</option>
                      <option value="formal">🎓 Trang trọng (Formal / Academic)</option>
                      <option value="friendly">🤝 Thân thiện (Friendly / Nội bộ)</option>
                      <option value="casual">✨ Tự nhiên (Casual / Thường nhật)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                    Mô Tả Mục Đích Sử Dụng
                  </label>
                  <input
                    type="text"
                    value={formData.descriptionText}
                    onChange={(e) => setFormData({ ...formData, descriptionText: e.target.value })}
                    placeholder="Mô tả phong cách gửi thư, đối tượng nhận..."
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-default)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* SECTION 2: BẢNG MÀU THƯƠNG HIỆU (BRAND COLOR PALETTE) */}
              <div style={{ background: 'var(--bg-surface-subtle)', padding: '18px', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 600, margin: '0 0 12px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Palette size={16} color={formData.brandColor} /> Bảng Màu Thương Hiệu (Brand Palette)
                </h3>
                
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
                  {COLOR_PRESETS.map((color) => {
                    const isSelected = formData.brandColor.toLowerCase() === color.primary.toLowerCase()
                    return (
                      <button
                        key={color.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, brandColor: color.primary, customHex: color.primary })}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: isSelected ? `2px solid ${color.primary}` : '1px solid var(--border-default)',
                          backgroundColor: isSelected ? 'rgba(255,255,255,0.08)' : 'var(--bg-surface)',
                          cursor: 'pointer',
                          boxShadow: isSelected ? `0 0 10px ${color.primary}40` : 'none',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <span style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: color.primary, boxShadow: '0 0 4px rgba(0,0,0,0.3)' }} />
                        <span style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: isSelected ? 600 : 400 }}>
                          {color.name}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Mã màu tùy chỉnh:</label>
                  <input
                    type="color"
                    value={formData.brandColor}
                    onChange={(e) => setFormData({ ...formData, brandColor: e.target.value, customHex: e.target.value })}
                    style={{ width: '32px', height: '32px', border: 'none', borderRadius: '6px', cursor: 'pointer', background: 'transparent' }}
                  />
                  <input
                    type="text"
                    value={formData.brandColor}
                    onChange={(e) => setFormData({ ...formData, brandColor: e.target.value, customHex: e.target.value })}
                    placeholder="#2563eb"
                    style={{
                      width: '100px',
                      padding: '5px 8px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-default)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      fontSize: '12px',
                      fontFamily: 'monospace',
                    }}
                  />
                </div>
              </div>

              {/* SECTION 3: PHONG CÁCH NỀN THƯ RIÊNG (CUSTOM BACKGROUND CANVAS) */}
              <div style={{ background: 'var(--bg-surface-subtle)', padding: '18px', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 600, margin: '0 0 12px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Layers size={16} /> Phong Cách Nền Thư Riêng (Background Style)
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  {BG_STYLES.map((bg) => {
                    const isSelected = formData.backgroundStyle === bg.id
                    return (
                      <div
                        key={bg.id}
                        onClick={() => setFormData({ ...formData, backgroundStyle: bg.id })}
                        style={{
                          padding: '12px',
                          borderRadius: '10px',
                          border: isSelected ? `2px solid ${formData.brandColor}` : '1px solid var(--border-default)',
                          backgroundColor: 'var(--bg-surface)',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                          boxShadow: isSelected ? `0 0 12px ${formData.brandColor}30` : 'none',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{bg.name}</span>
                          {isSelected && <Check size={14} color={formData.brandColor} />}
                        </div>
                        <div style={{ width: '100%', height: '22px', borderRadius: '4px', background: bg.preview }} />
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{bg.desc}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* SECTION 4: KÉO - THẢ BỐ CỤC KHỐI FORM (DRAG & DROP BLOCK BUILDER) */}
              <div style={{ background: 'var(--bg-surface-subtle)', padding: '18px', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <h3 style={{ fontSize: '14px', fontWeight: 600, margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Layout size={16} color={formData.brandColor} /> Bố Cục Khối Form Thư (Kéo Thả Vị Trí)
                  </h3>
                  <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    Kéo icon <GripVertical size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> để xếp lại thứ tự
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {blocks.map((block, index) => {
                    const isDragging = draggedBlockIndex === index
                    const isOver = dragOverBlockIndex === index
                    return (
                      <div
                        key={block.id}
                        draggable
                        onDragStart={() => handleDragStartBlock(index)}
                        onDragOver={(e) => handleDragOverBlock(e, index)}
                        onDrop={() => handleDropBlock(index)}
                        onDragEnd={() => { setDraggedBlockIndex(null); setDragOverBlockIndex(null) }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          backgroundColor: 'var(--bg-surface)',
                          border: isOver
                            ? `2px dashed ${formData.brandColor}`
                            : '1px solid var(--border-default)',
                          opacity: isDragging ? 0.4 : 1,
                          cursor: 'grab',
                          boxShadow: isDragging ? '0 8px 16px rgba(0,0,0,0.2)' : 'var(--shadow-xs)',
                          transition: 'border 0.15s ease, background-color 0.15s ease',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
                          <span style={{ color: 'var(--text-muted)', cursor: 'grab', display: 'flex', alignItems: 'center' }}>
                            <GripVertical size={16} />
                          </span>
                          
                          <input
                            type="checkbox"
                            checked={block.enabled}
                            onChange={() => handleToggleBlock(block.id)}
                            style={{ cursor: 'pointer', accentColor: formData.brandColor }}
                          />

                          <div style={{ flex: 1 }}>
                            <span style={{ fontSize: '13px', fontWeight: 600, color: block.enabled ? 'var(--text-primary)' : 'var(--text-muted)', textDecoration: block.enabled ? 'none' : 'line-through' }}>
                              {block.label}
                            </span>

                            {/* Inline quick editor for specific block types */}
                            {block.type === 'header' && block.enabled && (
                              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                                <input
                                  type="text"
                                  value={block.companyName}
                                  onChange={(e) => handleUpdateBlockField(block.id, 'companyName', e.target.value)}
                                  placeholder="Tên công ty"
                                  style={{ fontSize: '11.5px', padding: '3px 8px', borderRadius: '4px', border: '1px solid var(--border-default)', background: 'var(--bg-surface-subtle)', color: 'var(--text-primary)', flex: 1 }}
                                />
                                <input
                                  type="text"
                                  value={block.tagline}
                                  onChange={(e) => handleUpdateBlockField(block.id, 'tagline', e.target.value)}
                                  placeholder="Slogan / Tagline"
                                  style={{ fontSize: '11.5px', padding: '3px 8px', borderRadius: '4px', border: '1px solid var(--border-default)', background: 'var(--bg-surface-subtle)', color: 'var(--text-primary)', flex: 1 }}
                                />
                              </div>
                            )}

                            {block.type === 'cta' && block.enabled && (
                              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                                <input
                                  type="text"
                                  value={block.buttonText}
                                  onChange={(e) => handleUpdateBlockField(block.id, 'buttonText', e.target.value)}
                                  placeholder="Chữ trên nút CTA"
                                  style={{ fontSize: '11.5px', padding: '3px 8px', borderRadius: '4px', border: '1px solid var(--border-default)', background: 'var(--bg-surface-subtle)', color: 'var(--text-primary)', flex: 1 }}
                                />
                              </div>
                            )}

                            {block.type === 'signature' && block.enabled && (
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginTop: '6px' }}>
                                <input
                                  type="text"
                                  value={block.senderName}
                                  onChange={(e) => handleUpdateBlockField(block.id, 'senderName', e.target.value)}
                                  placeholder="Họ và tên"
                                  style={{ fontSize: '11.5px', padding: '3px 8px', borderRadius: '4px', border: '1px solid var(--border-default)', background: 'var(--bg-surface-subtle)', color: 'var(--text-primary)' }}
                                />
                                <input
                                  type="text"
                                  value={block.senderTitle}
                                  onChange={(e) => handleUpdateBlockField(block.id, 'senderTitle', e.target.value)}
                                  placeholder="Chức danh"
                                  style={{ fontSize: '11.5px', padding: '3px 8px', borderRadius: '4px', border: '1px solid var(--border-default)', background: 'var(--bg-surface-subtle)', color: 'var(--text-primary)' }}
                                />
                              </div>
                            )}
                          </div>
                        </div>

                        <span style={{ fontSize: '11px', color: block.enabled ? formData.brandColor : 'var(--text-dim)', fontWeight: 600 }}>
                          {block.enabled ? 'Đang bật' : 'Tắt'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* SAVE / CANCEL BUTTONS */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  Hủy Bỏ
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  style={{
                    padding: '9px 24px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: formData.brandColor,
                    color: '#fff',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: `0 4px 14px ${formData.brandColor}40`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <Check size={16} />
                  Lưu Phong Cách & Form Thư
                </button>
              </div>

            </div>

            {/* RIGHT COLUMN: LIVE VIP EMAIL CANVAS PREVIEW */}
            <div
              style={{
                position: 'sticky',
                top: '24px',
                background: 'var(--bg-surface-subtle)',
                borderRadius: '16px',
                border: '1px solid var(--border-default)',
                padding: '20px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Eye size={16} color={formData.brandColor} />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Bản Xem Trước Thư Trực Quan (Live Preview)
                  </span>
                </div>
                <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '10px', background: `${formData.brandColor}20`, color: formData.brandColor, fontWeight: 600 }}>
                  {formData.name || 'Form Mẫu'}
                </span>
              </div>

              {/* RENDERED EMAIL MOCKUP WINDOW */}
              <div
                style={{
                  borderRadius: '12px',
                  overflow: 'hidden',
                  boxShadow: '0 12px 28px rgba(0,0,0,0.2)',
                  border: currentBgMeta.cardBorder,
                  background: currentBgMeta.emailBg,
                  color: formData.backgroundStyle === 'dark_glass' ? '#f1f5f9' : '#1e293b',
                  fontSize: '13px',
                  lineHeight: '1.6',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                }}
              >
                {/* MOCK EMAIL TOP BAR */}
                <div style={{ padding: '8px 14px', background: 'rgba(0,0,0,0.08)', borderBottom: '1px solid rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444' }} />
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b' }} />
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }} />
                  <span style={{ fontSize: '11px', color: '#94a3b8', marginLeft: '6px' }}>To: client@partner-enterprise.com</span>
                </div>

                {/* EMAIL INNER BODY (RENDERED BLOCKS IN ORDER) */}
                <div style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {blocks.filter((b) => b.enabled).map((block) => {
                    if (block.type === 'header') {
                      return (
                        <div key={block.id} style={{ borderBottom: `2px solid ${formData.brandColor}`, paddingBottom: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ fontSize: '16px', fontWeight: 700, color: formData.brandColor, display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Building size={18} />
                              {block.companyName || 'Tập đoàn Công nghệ'}
                            </div>
                            <div style={{ fontSize: '11px', opacity: 0.75, marginTop: '2px' }}>
                              {block.tagline || 'Giải pháp chuyển đổi số'}
                            </div>
                          </div>
                          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: formData.brandColor, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800 }}>
                            {block.companyName ? block.companyName[0] : 'M'}
                          </div>
                        </div>
                      )
                    }

                    if (block.type === 'greeting') {
                      return (
                        <div key={block.id} style={{ fontWeight: 600 }}>
                          {formData.greeting_style || block.content}
                        </div>
                      )
                    }

                    if (block.type === 'body') {
                      return (
                        <div key={block.id} style={{ opacity: 0.9, whiteSpace: 'pre-line' }}>
                          MailPulse AI xin gửi lời chào trân trọng nhất. Chúng tôi đã xử lý xong yêu cầu công việc của Quý đơn vị và đính kèm báo cáo tiến độ tuần này.
                          {'\n\n'}
                          Toàn bộ dữ liệu phân tích và các mốc thời hạn quan trọng đã được hệ thống trí tuệ nhân tạo cập nhật đồng bộ.
                        </div>
                      )
                    }

                    if (block.type === 'cta') {
                      return (
                        <div key={block.id} style={{ textAlign: 'center', margin: '10px 0' }}>
                          <a
                            href="#preview"
                            onClick={(e) => e.preventDefault()}
                            style={{
                              display: 'inline-block',
                              padding: '10px 22px',
                              borderRadius: '8px',
                              backgroundColor: formData.brandColor,
                              color: '#fff',
                              textDecoration: 'none',
                              fontWeight: 600,
                              fontSize: '13px',
                              boxShadow: `0 4px 12px ${formData.brandColor}40`,
                            }}
                          >
                            {block.buttonText || 'Truy Cập Hệ Thống'} →
                          </a>
                        </div>
                      )
                    }

                    if (block.type === 'signature') {
                      return (
                        <div
                          key={block.id}
                          style={{
                            marginTop: '12px',
                            padding: '14px',
                            borderRadius: '10px',
                            background: formData.backgroundStyle === 'dark_glass' ? 'rgba(255,255,255,0.05)' : '#ffffff',
                            borderLeft: `4px solid ${formData.brandColor}`,
                            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                          }}
                        >
                          <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: `linear-gradient(135deg, ${formData.brandColor} 0%, #a855f7 100%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '15px' }}>
                            {block.senderName ? block.senderName[0] : 'U'}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{block.senderName || 'Lê Ngọc Khánh'}</div>
                            <div style={{ fontSize: '11.5px', color: formData.brandColor, fontWeight: 500 }}>{block.senderTitle || 'Trưởng nhóm Phát triển'}</div>
                            <div style={{ fontSize: '11px', opacity: 0.75, display: 'flex', gap: '10px', marginTop: '3px' }}>
                              <span>📞 {block.senderPhone || '0905 123 456'}</span>
                              <span>✉️ {block.senderEmail || 'khanh@mailpulse.ai'}</span>
                            </div>
                          </div>
                        </div>
                      )
                    }

                    if (block.type === 'footer') {
                      return (
                        <div key={block.id} style={{ borderTop: '1px dashed rgba(148, 163, 184, 0.3)', paddingTop: '12px', fontSize: '11px', opacity: 0.65, textAlign: 'center' }}>
                          {block.content}
                        </div>
                      )
                    }

                    return null
                  })}
                </div>
              </div>

              <div style={{ marginTop: '14px', fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center' }}>
                ✨ Mẫu thư này sẽ tự động gắn khi bạn chọn Persona này trong lúc soạn email & trả lời tự động.
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* PERSONA CARDS LIST WITH RICH BRAND BADGES & STYLING     */}
      {/* ======================================================== */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-dim)', fontSize: '14px' }}>
          Đang tải danh sách phong cách & form thương hiệu...
        </div>
      ) : personas.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '70px 24px',
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '16px',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '50%',
              backgroundColor: 'var(--accent-subtle)',
              color: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}
          >
            <Palette size={26} />
          </div>
          <h3 style={{ margin: '0 0 6px 0', color: 'var(--text-primary)', fontSize: '17px', fontWeight: 600 }}>
            Chưa có Form & Phong Cách Nào
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', maxWidth: '440px', margin: '0 auto 24px' }}>
            Tạo phong cách thương hiệu công ty đầu tiên với bảng màu riêng, nền riêng và bố cục kéo thả.
          </p>
          <button
            onClick={handleOpenCreate}
            style={{
              padding: '10px 22px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-text)',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Plus size={16} />
            + Tạo Ngay Form Đầu Tiên
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '22px' }}>
          {personas.map((p) => {
            const { summary, brandColor, backgroundStyle, blocks: pBlocks } = parsePersonaDescription(p.description)
            const activeBlocksCount = pBlocks.filter((b) => b.enabled).length
            const bgMeta = BG_STYLES.find((b) => b.id === backgroundStyle) || BG_STYLES[0]

            return (
              <div
                key={p.id}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderRadius: '16px',
                  border: p.is_default ? `2px solid ${brandColor}` : '1px solid var(--border-subtle)',
                  padding: '22px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: p.is_default ? `0 8px 24px ${brandColor}25` : '0 4px 16px rgba(0,0,0,0.04)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
              >
                {/* TOP BRAND ACCENT RIBBON */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '4px',
                    background: `linear-gradient(90deg, ${brandColor} 0%, ${brandColor}88 100%)`,
                  }}
                />

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          width: '12px',
                          height: '12px',
                          borderRadius: '50%',
                          backgroundColor: brandColor,
                          boxShadow: `0 0 8px ${brandColor}`,
                        }}
                      />
                      <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {p.name}
                      </h3>
                    </div>

                    {p.is_default && (
                      <span
                        style={{
                          backgroundColor: `${brandColor}20`,
                          color: brandColor,
                          padding: '3px 10px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Star size={11} fill="currentColor" />
                        Mặc Định
                      </span>
                    )}
                  </div>

                  <p
                    style={{
                      margin: '0 0 16px 0',
                      fontSize: '13px',
                      color: 'var(--text-muted)',
                      minHeight: '36px',
                      lineHeight: '1.45',
                    }}
                  >
                    {summary || 'Chưa có mô tả chi tiết.'}
                  </p>

                  {/* MINI FORM STYLE PILLS */}
                  <div
                    style={{
                      backgroundColor: 'var(--bg-surface-subtle)',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      fontSize: '12px',
                      marginBottom: '18px',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Màu thương hiệu:</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: brandColor }} />
                        {brandColor}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Nền thư:</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{bgMeta.name}</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Khối form hoạt động:</span>
                      <span style={{ fontWeight: 600, color: brandColor }}>{activeBlocksCount} / 6 khối</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Ngữ điệu AI:</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.tone}</span>
                    </div>
                  </div>
                </div>

                {/* BOTTOM ACTION BUTTONS */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: '14px',
                  }}
                >
                  {!p.is_default ? (
                    <button
                      onClick={() => handleSetDefault(p.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: brandColor,
                        fontSize: '12.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      Đặt làm mặc định
                    </button>
                  ) : (
                    <span
                      style={{
                        fontSize: '12px',
                        color: 'var(--success)',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Check size={14} />
                      Đang kích hoạt
                    </span>
                  )}

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => handleOpenEdit(p)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-default)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        transition: 'background-color 0.15s ease',
                      }}
                    >
                      <Edit3 size={13} />
                      Sửa Form & Màu
                    </button>
                    {!p.is_default && (
                      <button
                        onClick={() => handleDelete(p.id)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '6px',
                          border: '1px solid rgba(239, 68, 68, 0.2)',
                          backgroundColor: 'rgba(239, 68, 68, 0.08)',
                          color: '#ef4444',
                          fontSize: '12px',
                          fontWeight: 500,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

              </div>
            )
          })}
        </div>
      )}

    </div>
  )
}
