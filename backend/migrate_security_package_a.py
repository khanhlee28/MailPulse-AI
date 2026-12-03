"""Preflight and optionally add identity/default uniqueness indexes.

Run without arguments to inspect only. Pass --apply after reviewing the
preflight output; this script never changes rows or transfers account ownership.
"""

import argparse
from collections import defaultdict

from sqlalchemy import inspect, select

from app.db.session import engine
from app.models.connected_account import ConnectedAccount


INDEX_NAMES = {
    "uq_connected_accounts_provider_subject",
    "uq_connected_accounts_user_default",
}


def _find_conflicts(database_engine=engine):
    with database_engine.connect() as connection:
        rows = connection.execute(
            select(
                ConnectedAccount.id,
                ConnectedAccount.provider,
                ConnectedAccount.provider_account_id,
                ConnectedAccount.user_id,
                ConnectedAccount.is_default,
            )
        ).all()
    subjects = defaultdict(list)
    defaults = defaultdict(list)
    for row in rows:
        if row.provider_account_id:
            subjects[(row.provider, row.provider_account_id)].append(row.id)
        if row.is_default:
            defaults[row.user_id].append(row.id)
    duplicate_subjects = [ids for ids in subjects.values() if len(ids) > 1]
    duplicate_defaults = [ids for ids in defaults.values() if len(ids) > 1]
    return duplicate_subjects, duplicate_defaults


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="Create the indexes after a clean preflight.")
    args = parser.parse_args()

    if "connected_accounts" not in inspect(engine).get_table_names():
        raise SystemExit("Preflight failed: connected_accounts table does not exist.")

    duplicate_subjects, duplicate_defaults = _find_conflicts()
    if duplicate_subjects:
        print(f"Duplicate Google identities need manual review (account IDs): {duplicate_subjects}")
    if duplicate_defaults:
        print(f"Multiple default accounts need manual review (account IDs): {duplicate_defaults}")
    if duplicate_subjects or duplicate_defaults:
        raise SystemExit("Preflight failed; no indexes were created and no data was changed.")

    existing_indexes = {index["name"] for index in inspect(engine).get_indexes("connected_accounts")}
    if args.apply:
        for index in ConnectedAccount.__table__.indexes:
            if index.name in INDEX_NAMES and index.name not in existing_indexes:
                index.create(bind=engine, checkfirst=True)
                print(f"Created index: {index.name}")
        print("Index migration completed.")
    else:
        missing = INDEX_NAMES - existing_indexes
        if missing:
            print(f"Preflight passed; indexes not yet created: {sorted(missing)}")
        else:
            print("Preflight passed; required indexes already exist.")
        print("No changes were made. Re-run with --apply only after reviewing this result.")


if __name__ == "__main__":
    main()
