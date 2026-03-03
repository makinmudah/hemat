# Story 8.2: Edit Profile

Status: done

## Story

As a user,
I want to edit my display name and avatar,
so that I can personalize the app.

## Acceptance Criteria

1. **AC1** — Tapping "Edit Profile" button enters edit mode (inline or modal).
2. **AC2** — User can edit displayName (text input) and select avatar (emoji preset picker).
3. **AC3** — Changes are saved to IndexedDB `userProfile` table and `profileSlice` on save.
4. **AC4** — Updated displayName and avatar reflect immediately in the profile screen.
5. **AC5** — `npm run lint` passes with zero errors.

## Tasks / Subtasks

- [x] Task 1: Add edit mode to Profile.jsx (AC: 1, 2)
  - [x] 1.1 — `isEditing` state added to Profile component
  - [x] 1.2 — In edit mode: `Input` for displayName, emoji grid picker for avatar
  - [x] 1.3 — Avatar picker: 12 preset emojis (👤, 😊, 🧑, 👨, 👩, 🦊, 🐱, 🐻, 🌟, 💎, 🚀, 🎮)

- [x] Task 2: Save changes (AC: 3, 4)
  - [x] 2.1 — Save dispatches `updateProfile`, persists to `db.userProfile.update(1, ...)`
  - [x] 2.2 — Exits edit mode, shows `message.success('Profile updated')`
  - [x] 2.3 — Cancel exits edit mode; `startEdit` resets state from current `profile` on next open

- [x] Task 3: Lint (AC: 5)
  - [x] 3.1 — `npm run lint` passes 0 errors

## Dev Notes

### Edit Mode Pattern
Use inline edit mode (same card transforms) rather than a separate modal:
- "Edit Profile" button sets `isEditing = true`
- Avatar becomes a clickable emoji picker (grid of preset emojis)
- DisplayName becomes an Input
- Save/Cancel buttons appear

### Emoji Preset List
```js
const AVATAR_OPTIONS = ['👤', '😊', '🧑', '👨', '👩', '🦊', '🐱', '🐻', '🌟', '💎', '🚀', '🎮'];
```
Render as a small grid of clickable emoji buttons.

### Save Logic
```js
const handleSave = async () => {
  const updated = { displayName: editedName, avatar: editedAvatar };
  dispatch(updateProfile(updated));
  await db.userProfile.update(1, updated);
  message.success('Profile updated');
  setIsEditing(false);
};
```

### Files to Modify
| File | Action |
|------|--------|
| `src/features/profile/components/Profile.jsx` | MODIFY — add edit mode, emoji picker |

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 8.2]

## Dev Agent Record

### Agent Model Used
anthropic/claude-sonnet-4-6

### Debug Log References

### Completion Notes List
- **Edit mode**: Added `isEditing` state; tapping "Edit Profile" toggles to edit mode
- **Avatar picker**: Grid of 12 preset emojis (👤, 😊, 🧑, 👨, 👩, 🦊, 🐱, 🐻, 🌟, 💎, 🚀, 🎮); selected avatar shown in colored circle
- **Name input**: `Input` component for displayName; validation for non-empty
- **Save/Cancel**: Save persists to `profileSlice` and `db.userProfile`; Cancel reverts changes; success message on save
- **lint**: 0 errors

### File List
- `hemat/src/features/profile/components/Profile.jsx` — MODIFIED (edit mode, avatar picker, save/cancel)

### Code Review Fixes (2026-02-27)
- [H1 FIXED] Checked all 3 tasks `[ ]` → `[x]` (story file)
- All ACs verified: `isEditing` state ✅, 12-emoji picker ✅, Input validation (non-empty) ✅, save dispatches `updateProfile` + persists to IndexedDB ✅, cancel reverts via `startEdit` reset ✅, `message.success` on save ✅
