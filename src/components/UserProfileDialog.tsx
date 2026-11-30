import { useState } from 'react';
import type { AppUser, LanguageTag, UserGroup, UserRole } from '../types';

interface ProfileFields {
  name: string;
  role: UserRole;
  village: string;
  language: LanguageTag;
  groupId: string | null;
}

interface UserProfileDialogProps {
  user: AppUser | null;
  groups: UserGroup[];
  isFirstUser: boolean;
  canClose: boolean;
  onClose: () => void;
  onSave: (fields: ProfileFields) => void;
}

const languages: Array<{ value: LanguageTag; label: string }> = [
  { value: 'hi', label: 'Hindi / हिन्दी' },
  { value: 'kn', label: 'Kannada / ಕನ್ನಡ' },
  { value: 'hinglish', label: 'Hinglish / code-switched' },
  { value: 'en', label: 'English' }
];

export function UserProfileDialog({ user, groups, isFirstUser, canClose, onClose, onSave }: UserProfileDialogProps) {
  const [draft, setDraft] = useState<ProfileFields>({
    name: user?.name ?? '',
    role: user?.role ?? 'field',
    village: user?.village ?? '',
    language: user?.language ?? 'hi',
    groupId: user?.groupId ?? null
  });

  const patch = (value: Partial<ProfileFields>) => setDraft((current) => ({ ...current, ...value }));

  return (
    <div className="dialog-backdrop" role="presentation">
      <section className="dialog" role="dialog" aria-modal="true" aria-label="User profile">
        <div className="dialog-title">
          <strong>{user ? 'EDIT MY PROFILE' : 'FIELD USER ENROLLMENT'}</strong>
          {canClose ? <button type="button" className="btn btn-small" onClick={onClose}>CLOSE</button> : null}
        </div>
        <div className="dialog-body">
          <p className="helper">
            {isFirstUser
              ? 'The first enrolled user on this installation becomes the administrator with full console access.'
              : 'This identity is attached to every case action, voice session, chat message and log entry.'}
          </p>
          <label className="field">
            <span>Full name (required)</span>
            <input value={draft.name} onChange={(event) => patch({ name: event.currentTarget.value })} />
          </label>
          <div className="field-grid two">
            <label className="field">
              <span>Role</span>
              <select
                value={draft.role}
                disabled={isFirstUser}
                onChange={(event) => patch({ role: event.currentTarget.value as UserRole })}
              >
                <option value="admin">Administrator</option>
                <option value="field">Field recorder</option>
                <option value="observer">Observer / read-only</option>
              </select>
            </label>
            <label className="field">
              <span>Language</span>
              <select value={draft.language} onChange={(event) => patch({ language: event.currentTarget.value as LanguageTag })}>
                {languages.map((language) => <option key={language.value} value={language.value}>{language.label}</option>)}
              </select>
            </label>
          </div>
          <div className="field-grid two">
            <label className="field">
              <span>Village / posting</span>
              <input value={draft.village} onChange={(event) => patch({ village: event.currentTarget.value })} />
            </label>
            <label className="field">
              <span>Group</span>
              <select value={draft.groupId ?? ''} onChange={(event) => patch({ groupId: event.currentTarget.value || null })}>
                <option value="">Ungrouped</option>
                {groups.map((group) => <option key={group.id} value={group.id}>{group.name} ({group.code})</option>)}
              </select>
            </label>
          </div>
        </div>
        <div className="dialog-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!draft.name.trim()}
            onClick={() => onSave({ ...draft, name: draft.name.trim() })}
          >
            {user ? 'SAVE PROFILE' : 'ENROLL USER'}
          </button>
        </div>
      </section>
    </div>
  );
}
