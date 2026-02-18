import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, Typography, Flex, Switch, Button, Divider, Input, message, theme } from 'antd';
import { EditOutlined, BellOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { toggleTheme } from '@/store/slices/themeSlice';
import { updateProfile } from '@/store/slices/profileSlice';
import { db } from '@/shared/services/db';

const { Text, Title } = Typography;

const AVATAR_OPTIONS = ['👤', '😊', '🧑', '👨', '👩', '🦊', '🐱', '🐻', '🌟', '💎', '🚀', '🎮'];

export function Profile() {
  const { token } = theme.useToken();
  const dispatch = useDispatch();
  const profile = useSelector(state => state.profile);
  const themeMode = useSelector(state => state.theme.mode);

  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(profile.displayName);
  const [editedAvatar, setEditedAvatar] = useState(profile.avatar);

  const isDarkMode = themeMode === 'dark';

  const handleThemeToggle = async (checked) => {
    dispatch(toggleTheme());
    const newTheme = checked ? 'dark' : 'light';
    await db.userProfile.update(1, { theme: newTheme });
  };

  const handleNotificationToggle = async (checked) => {
    const newPrefs = { ...profile.notificationPrefs, streakReminders: checked };
    dispatch(updateProfile({ notificationPrefs: newPrefs }));
    await db.userProfile.update(1, { notificationPrefs: JSON.stringify(newPrefs) });
  };

  const startEdit = () => {
    setEditedName(profile.displayName);
    setEditedAvatar(profile.avatar);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
  };

  const saveEdit = async () => {
    if (!editedName.trim()) {
      message.error('Display name cannot be empty');
      return;
    }
    const updated = { displayName: editedName.trim(), avatar: editedAvatar };
    dispatch(updateProfile(updated));
    await db.userProfile.update(1, updated);
    message.success('Profile updated');
    setIsEditing(false);
  };

  return (
    <Flex vertical gap={12} style={{ padding: 16 }}>

      {/* ── Profile card ─────────────────────────────────────────────────────── */}
      <Card styles={{ body: { padding: '20px' } }}>
        <Flex vertical align="center" gap={12}>
          {isEditing ? (
            <>
              {/* Avatar picker */}
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  background: token.colorPrimary,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 36,
                  marginBottom: 8,
                }}
              >
                {editedAvatar}
              </div>
              <Flex wrap="wrap" gap={8} justify="center" style={{ maxWidth: 200 }}>
                {AVATAR_OPTIONS.map((emoji) => (
                  <Button
                    key={emoji}
                    type={editedAvatar === emoji ? 'primary' : 'default'}
                    onClick={() => setEditedAvatar(emoji)}
                    style={{ fontSize: 20, padding: '4px 8px', minWidth: 40 }}
                  >
                    {emoji}
                  </Button>
                ))}
              </Flex>

              {/* Name input */}
              <Input
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                placeholder="Display name"
                style={{ marginTop: 12, textAlign: 'center' }}
              />

              {/* Save/Cancel buttons */}
              <Flex gap={8} style={{ marginTop: 8 }}>
                <Button icon={<CheckOutlined />} type="primary" onClick={saveEdit}>
                  Save
                </Button>
                <Button icon={<CloseOutlined />} onClick={cancelEdit}>
                  Cancel
                </Button>
              </Flex>
            </>
          ) : (
            <>
              {/* Avatar */}
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  background: token.colorPrimary,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 36,
                }}
              >
                {profile.avatar}
              </div>

              {/* Display name */}
              <Title level={4} style={{ margin: 0 }}>
                {profile.displayName}
              </Title>

              {/* Currency preference */}
              <Text type="secondary">
                Currency: {profile.currencyPref}
              </Text>

              {/* Edit button */}
              <Button
                type="primary"
                icon={<EditOutlined />}
                style={{ marginTop: 8 }}
                onClick={startEdit}
              >
                Edit Profile
              </Button>
            </>
          )}
        </Flex>
      </Card>

      {/* ── Settings card ────────────────────────────────────────────────────── */}
      <Card
        title={<Text strong>Settings</Text>}
        styles={{ body: { padding: 0 } }}
      >
        {/* Dark mode toggle */}
        <Flex
          justify="space-between"
          align="center"
          style={{ padding: '12px 16px' }}
        >
          <Text>Dark Mode</Text>
          <Switch
            checked={isDarkMode}
            onChange={handleThemeToggle}
          />
        </Flex>

        <Divider style={{ margin: 0 }} />

        {/* Streak reminders toggle */}
        <Flex
          justify="space-between"
          align="center"
          style={{ padding: '12px 16px' }}
        >
          <Flex align="center" gap={8}>
            <BellOutlined style={{ color: token.colorTextSecondary }} />
            <Text>Streak Reminders</Text>
          </Flex>
          <Switch
            checked={profile.notificationPrefs?.streakReminders ?? true}
            onChange={handleNotificationToggle}
          />
        </Flex>
      </Card>

    </Flex>
  );
}

export default Profile;
