# Story 8.2: Edit Profile

Status: review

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

- [ ] Task 1: Add edit mode to Profile.jsx (AC: 1, 2)
  - [ ] 1.1 — Add `isEditing` state to Profile component
  - [ ] 1.2 — In edit mode: show Input for displayName, emoji picker for avatar
  - [ ] 1.3 — Avatar picker: preset list of 8-12 common emojis (👤, 😊, 🧑, 👨, 👩, 🦊, 🐱, 🐻, 🌟, 💎, 🚀, 🎮)

- [ ] Task 2: Save changes (AC: 3, 4)
  - [ ] 2.1 — On Save: dispatch `updateProfile`, persist to `db.userProfile.update(1, ...)`
  - [ ] 2.2 — Exit edit mode, show success message via `message.success`
  - [ ] 2.3 — On Cancel: revert to original values, exit edit mode

- [ ] Task 3: Lint (AC: 5)
  - [ ] 3.1 — Run `npm run lint` and fix any issues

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
