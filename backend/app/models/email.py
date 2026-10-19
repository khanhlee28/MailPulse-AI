from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey, UniqueConstraint, func, Unicode, UnicodeText
from sqlalchemy.orm import relationship
from app.db.base import Base

class EmailThread(Base):
    __tablename__ = "email_threads"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    connected_account_id = Column(Integer, ForeignKey("connected_accounts.id", ondelete="CASCADE"), nullable=False, index=True)
    gmail_thread_id = Column(String(255), nullable=False, index=True)
    subject = Column(UnicodeText, nullable=True)
    snippet = Column(UnicodeText, nullable=True)
    last_message_date = Column(DateTime(timezone=True), nullable=True, index=True)
    message_count = Column(Integer, default=1, nullable=False)
    is_unread = Column(Boolean, default=False, nullable=False)
    is_starred = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("connected_account_id", "gmail_thread_id", name="uq_account_thread_id"),
    )

    # Relationships
    connected_account = relationship("ConnectedAccount", back_populates="threads")
    messages = relationship("EmailMessage", back_populates="thread")


class EmailMessage(Base):
    __tablename__ = "email_messages"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    connected_account_id = Column(Integer, ForeignKey("connected_accounts.id", ondelete="CASCADE"), nullable=False, index=True)
    thread_id = Column(Integer, ForeignKey("email_threads.id", ondelete="NO ACTION"), nullable=True, index=True)
    gmail_message_id = Column(String(255), nullable=False, index=True)
    sender = Column(Unicode(450), nullable=False, index=True)
    recipient = Column(UnicodeText, nullable=True)
    cc = Column(UnicodeText, nullable=True)
    bcc = Column(UnicodeText, nullable=True)
    subject = Column(UnicodeText, nullable=True)
    snippet = Column(UnicodeText, nullable=True)
    body_plain = Column(UnicodeText, nullable=True)
    body_html = Column(UnicodeText, nullable=True)
    internal_date = Column(DateTime(timezone=True), nullable=True, index=True)
    is_read = Column(Boolean, default=False, nullable=False, index=True)
    is_starred = Column(Boolean, default=False, nullable=False, index=True)
    is_archived = Column(Boolean, default=False, nullable=False, index=True)
    is_trashed = Column(Boolean, default=False, nullable=False, index=True)
    has_attachments = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("connected_account_id", "gmail_message_id", name="uq_account_gmail_message_id"),
    )

    # Relationships
    connected_account = relationship("ConnectedAccount", back_populates="messages")
    thread = relationship("EmailThread", back_populates="messages")
    attachments = relationship("EmailAttachment", back_populates="message", cascade="all, delete-orphan")
    message_labels = relationship("EmailMessageLabel", back_populates="message", cascade="all, delete-orphan")
    analysis = relationship("EmailAnalysis", back_populates="message", uselist=False, cascade="all, delete-orphan")
    actions = relationship("ExtractedAction", back_populates="message", cascade="all, delete-orphan")
    deadlines = relationship("Deadline", back_populates="message", cascade="all, delete-orphan")

    @property
    def account_id(self):
        return self.connected_account_id

    @property
    def from_address(self):
        return self.sender

    @from_address.setter
    def from_address(self, val):
        self.sender = val

    @property
    def to_addresses(self):
        return self.recipient

    @to_addresses.setter
    def to_addresses(self, val):
        self.recipient = val

    @property
    def cc_addresses(self):
        return self.cc

    @cc_addresses.setter
    def cc_addresses(self, val):
        self.cc = val

    @property
    def bcc_addresses(self):
        return self.bcc

    @bcc_addresses.setter
    def bcc_addresses(self, val):
        self.bcc = val

    @property
    def received_at(self):
        return self.internal_date


class EmailAttachment(Base):
    __tablename__ = "email_attachments"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    message_id = Column(Integer, ForeignKey("email_messages.id", ondelete="CASCADE"), nullable=False, index=True)
    gmail_attachment_id = Column(String(255), nullable=True)
    filename = Column(String(255), nullable=False)
    mime_type = Column(String(100), nullable=True)
    size_bytes = Column(Integer, default=0, nullable=False)
    file_path = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    message = relationship("EmailMessage", back_populates="attachments")


class EmailLabel(Base):
    __tablename__ = "email_labels"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    connected_account_id = Column(Integer, ForeignKey("connected_accounts.id", ondelete="CASCADE"), nullable=False, index=True)
    gmail_label_id = Column(String(100), nullable=False)
    name = Column(String(100), nullable=False)
    label_type = Column(String(50), default="user", nullable=False)  # 'system' or 'user'
    color = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("connected_account_id", "gmail_label_id", name="uq_account_label_id"),
    )

    # Relationships
    connected_account = relationship("ConnectedAccount", back_populates="labels")
    message_labels = relationship("EmailMessageLabel", back_populates="label")


class EmailMessageLabel(Base):
    __tablename__ = "email_message_labels"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    message_id = Column(Integer, ForeignKey("email_messages.id", ondelete="CASCADE"), nullable=False, index=True)
    label_id = Column(Integer, ForeignKey("email_labels.id", ondelete="NO ACTION"), nullable=False, index=True)

    __table_args__ = (
        UniqueConstraint("message_id", "label_id", name="uq_message_label"),
    )

    # Relationships
    message = relationship("EmailMessage", back_populates="message_labels")
    label = relationship("EmailLabel", back_populates="message_labels")


class EmailDraft(Base):
    __tablename__ = "email_drafts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    connected_account_id = Column(Integer, ForeignKey("connected_accounts.id", ondelete="CASCADE"), nullable=False, index=True)
    gmail_draft_id = Column(String(255), nullable=True, index=True)
    thread_id = Column(String(255), nullable=True, index=True)
    to_recipients = Column(UnicodeText, nullable=True)
    cc_recipients = Column(UnicodeText, nullable=True)
    bcc_recipients = Column(UnicodeText, nullable=True)
    subject = Column(UnicodeText, nullable=True)
    body_html = Column(UnicodeText, nullable=True)
    body_plain = Column(UnicodeText, nullable=True)
    in_reply_to_message_id = Column(String(255), nullable=True)
    status = Column(String(50), default="local_draft", nullable=False, index=True)  # local_draft, gmail_draft, sent, failed, discarded
    source = Column(String(50), default="manual", nullable=False)  # manual, ai_reply, compose, reply, reply_all, forward
    persona_id = Column(Integer, ForeignKey("personas.id", ondelete="NO ACTION"), nullable=True, index=True)
    ai_generated = Column(Boolean, default=False, nullable=False)
    sent_message_id = Column(String(255), nullable=True)
    sent_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    connected_account = relationship("ConnectedAccount", back_populates="drafts")
    persona = relationship("Persona", back_populates="drafts")

    @property
    def reply_to_message_id(self):
        return self.in_reply_to_message_id

    @reply_to_message_id.setter
    def reply_to_message_id(self, val):
        self.in_reply_to_message_id = val

    @property
    def body_text(self):
        return self.body_plain

    @body_text.setter
    def body_text(self, val):
        self.body_plain = val

    @property
    def to_addresses(self):
        return self.to_recipients

    @to_addresses.setter
    def to_addresses(self, val):
        self.to_recipients = val

    @property
    def cc_addresses(self):
        return self.cc_recipients

    @cc_addresses.setter
    def cc_addresses(self, val):
        self.cc_recipients = val

    @property
    def bcc_addresses(self):
        return self.bcc_recipients

    @bcc_addresses.setter
    def bcc_addresses(self, val):
        self.bcc_recipients = val
