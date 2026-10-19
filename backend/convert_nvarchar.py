import sys
from app.db.session import engine
from sqlalchemy import text

def run_migration():
    statements = [
        # Drop index on sender if exists
        "IF EXISTS (SELECT * FROM sys.indexes WHERE name = 'ix_email_messages_sender' AND object_id = OBJECT_ID('email_messages')) DROP INDEX ix_email_messages_sender ON email_messages",
        
        # Alter email_messages columns to NVARCHAR
        "ALTER TABLE email_messages ALTER COLUMN subject NVARCHAR(MAX)",
        "ALTER TABLE email_messages ALTER COLUMN snippet NVARCHAR(MAX)",
        "ALTER TABLE email_messages ALTER COLUMN body_plain NVARCHAR(MAX)",
        "ALTER TABLE email_messages ALTER COLUMN body_html NVARCHAR(MAX)",
        "ALTER TABLE email_messages ALTER COLUMN sender NVARCHAR(450)",
        "ALTER TABLE email_messages ALTER COLUMN recipient NVARCHAR(MAX)",
        "ALTER TABLE email_messages ALTER COLUMN cc NVARCHAR(MAX)",
        "ALTER TABLE email_messages ALTER COLUMN bcc NVARCHAR(MAX)",
        
        # Recreate index on sender
        "CREATE INDEX ix_email_messages_sender ON email_messages (sender)",
        
        # Alter email_threads
        "ALTER TABLE email_threads ALTER COLUMN subject NVARCHAR(MAX)",
        "ALTER TABLE email_threads ALTER COLUMN snippet NVARCHAR(MAX)",
        
        # Alter email_analysis
        "ALTER TABLE email_analysis ALTER COLUMN summary NVARCHAR(MAX)",
        "ALTER TABLE email_analysis ALTER COLUMN priority_reason NVARCHAR(MAX)",
        
        # Alter extracted_actions
        "ALTER TABLE extracted_actions ALTER COLUMN title NVARCHAR(MAX)",
        "ALTER TABLE extracted_actions ALTER COLUMN description NVARCHAR(MAX)",
        "ALTER TABLE extracted_actions ALTER COLUMN assignee NVARCHAR(255)",
        
        # Alter deadlines
        "ALTER TABLE deadlines ALTER COLUMN raw_deadline_text NVARCHAR(MAX)",
        
        # Alter email_drafts
        "ALTER TABLE email_drafts ALTER COLUMN subject NVARCHAR(MAX)",
        "ALTER TABLE email_drafts ALTER COLUMN body_plain NVARCHAR(MAX)",
        "ALTER TABLE email_drafts ALTER COLUMN body_html NVARCHAR(MAX)",
        "ALTER TABLE email_drafts ALTER COLUMN to_recipients NVARCHAR(MAX)",
        "ALTER TABLE email_drafts ALTER COLUMN cc_recipients NVARCHAR(MAX)",
        "ALTER TABLE email_drafts ALTER COLUMN bcc_recipients NVARCHAR(MAX)",
        
        # Alter email_attachments
        "ALTER TABLE email_attachments ALTER COLUMN filename NVARCHAR(500)",
        
        # Alter users & personas
        "ALTER TABLE users ALTER COLUMN full_name NVARCHAR(255)",
        "ALTER TABLE personas ALTER COLUMN name NVARCHAR(255)",
        "ALTER TABLE personas ALTER COLUMN description NVARCHAR(MAX)",
        "ALTER TABLE personas ALTER COLUMN greeting_style NVARCHAR(MAX)",
        "ALTER TABLE personas ALTER COLUMN closing_style NVARCHAR(MAX)",
        
        # Clear out previously corrupted messages and sync state so fresh sync re-downloads them with full Vietnamese Unicode!
        "DELETE FROM email_messages",
        "DELETE FROM email_threads",
        "UPDATE sync_states SET history_id = NULL",
    ]

    with engine.begin() as conn:
        for stmt in statements:
            print(f"Running: {stmt[:60]}...")
            conn.execute(text(stmt))
    
    print("\n✅ MIGRATION TO NVARCHAR COMPLETED SUCCESSFULLY!")

if __name__ == '__main__':
    run_migration()
