from app.db.session import engine
from sqlalchemy import text

def run_migration():
    print("Running Milestone 5 ConnectedAccount migration...")
    with engine.connect() as conn:
        cols = [r[0] for r in conn.execute(text("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'connected_accounts'")).fetchall()]
        print("Existing columns:", cols)
        
        if 'connection_status' not in cols:
            conn.execute(text("ALTER TABLE connected_accounts ADD connection_status VARCHAR(50) NOT NULL CONSTRAINT DF_ca_conn_status DEFAULT 'connected'"))
            print("Added connection_status")
        else:
            print("connection_status already exists")
            
        if 'sync_enabled' not in cols:
            conn.execute(text("ALTER TABLE connected_accounts ADD sync_enabled BIT NOT NULL CONSTRAINT DF_ca_sync_enabled DEFAULT 1"))
            print("Added sync_enabled")
        else:
            print("sync_enabled already exists")
            
        if 'provider_account_id' not in cols:
            conn.execute(text("ALTER TABLE connected_accounts ADD provider_account_id VARCHAR(100) NULL"))
            print("Added provider_account_id")
        else:
            print("provider_account_id already exists")
            
        conn.commit()
    print("Migration finished successfully!")

if __name__ == "__main__":
    run_migration()
