import React from 'react'
import { CalendarDays, CheckSquare, FileText, Inbox, Link2, PenLine, Sparkles, UserRound } from 'lucide-react'

const icons = { CalendarDays, CheckSquare, FileText, Inbox, Link2, PenLine, Sparkles, UserRound }

export default function WorkspaceTitle({ icon, title, description }) {
  const Icon = icons[icon]
  return (
    <div className="workspace-title">
      <span className="workspace-title-icon"><Icon size={23} aria-hidden="true" /></span>
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
    </div>
  )
}
