"use client";

import React, { useState, useTransition } from 'react';

import Flash from '@/components/admin/Flash';
import { removeAccount } from '@/app/admin/actions';

/** Every admin login, with a Remove button on the extra ones for the main admin. */
export default function AccountsList({ accounts, canRemove }) {
  const [result, setResult] = useState(null);
  const [pending, startTransition] = useTransition();

  const remove = (username) => {
    if (!window.confirm(`Remove the admin account “${username}”? It will be signed out and cannot sign in again.`)) return;
    startTransition(async () => {
      setResult(await removeAccount(username));
    });
  };

  return (
    <>
      <Flash result={result} />
      <ul className="list-unstyled mb-0">
        {accounts.map((account) => (
          <li key={account.username} className="d-flex flex-wrap align-items-center gap-3 py-2">
            <strong>{account.username}</strong>
            <span className={`admin-badge ${account.main ? 'live' : ''}`}>
              {account.main ? 'Main admin' : 'Extra account'}
            </span>
            {canRemove && !account.main && (
              <button
                type="button"
                className="admin-btn admin-btn-danger ms-auto"
                disabled={pending}
                onClick={() => remove(account.username)}
              >
                <i className="bi bi-trash3-fill" aria-hidden="true" />
                {pending ? 'Removing…' : 'Remove'}
              </button>
            )}
          </li>
        ))}
      </ul>
      {accounts.length > 1 && (
        <div className="hint mt-2">
          Changing or resetting the main password does not affect extra accounts. Remove any you do not recognise.
        </div>
      )}
    </>
  );
}
