import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, Typography, Flex, Switch, Button, Divider, Input, Modal, Tag, message, theme } from 'antd';
import { EditOutlined, BellOutlined, CheckOutlined, CloseOutlined, GoogleOutlined, LogoutOutlined, ApiOutlined, CheckCircleOutlined, DisconnectOutlined } from '@ant-design/icons';
import { ProfileAvatar } from '@/shared/components/ProfileAvatar';
import { toggleTheme } from '@/store/slices/themeSlice';
import { updateProfile } from '@/store/slices/profileSlice';
import { setUnauthenticated } from '@/store/slices/authSlice';
import { profileApi } from '@/shared/services/profileApi';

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
  const [geminiModalOpen, setGeminiModalOpen] = useState(false);
  const [geminiKey, setGeminiKey] = useState('');
  const [geminiSaving, setGeminiSaving] = useState(false);
  const geminiKeyConfigured = useSelector(state => state.profile.geminiKeyConfigured);

  const isDarkMode = themeMode === 'dark';

  const handleLogout = async () => {
    await fetch(`${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    dispatch(setUnauthenticated());
  };

  const handleThemeToggle = async (checked) => {
    dispatch(toggleTheme());
    const newTheme = checked ? 'dark' : 'light';
    await profileApi.update({ theme: newTheme });
  };

  const handleNotificationToggle = async (checked) => {
    const newPrefs = { ...profile.notificationPrefs, streakReminders: checked };
    dispatch(updateProfile({ notificationPrefs: newPrefs }));
    await profileApi.update({ notificationPrefs: newPrefs });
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
    await profileApi.update(updated);
    message.success('Profile updated');
    setIsEditing(false);
  };

  const handleConnectGemini = async () => {
    setGeminiSaving(true);
    try {
      const updated = await profileApi.updateGeminiKey(geminiKey.trim());
      dispatch(updateProfile(updated));
      message.success('Gemini connected');
      setGeminiModalOpen(false);
      setGeminiKey('');
    } catch (err) {
      message.error(err.message || 'Failed to save Gemini key');
    } finally {
      setGeminiSaving(false);
    }
  };

  const handleDisconnectGemini = async () => {
    try {
      const updated = await profileApi.clearGeminiKey();
      dispatch(updateProfile(updated));
      message.success('Gemini disconnected');
    } catch (err) {
      message.error(err.message || 'Failed to disconnect Gemini');
    }
  };


  return (
    <Flex vertical gap={12} style={{ padding: 16 }}>

      {/* ── Profile card ─────────────────────────────────────────────────────── */}
      <Card styles={{ body: { padding: '20px' } }}>
        <Flex vertical align="center" gap={12}>
          {isEditing ? (
            <>
              {/* Avatar picker */}
              <ProfileAvatar avatar={editedAvatar} size={72} style={{ marginBottom: 8 }} />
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
              <Button
                icon={<GoogleOutlined />}
                onClick={() => {
                  if (window.confirm('This will leave the page and discard unsaved edits. Continue?')) {
                    window.location.href = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/auth/google`;
                  }
                }}
                style={{ marginTop: 4 }}
              >
                Sync with Google
              </Button>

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
              <ProfileAvatar avatar={profile.avatar} size={72} />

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

        <Divider style={{ margin: 0 }} />

        {/* Logout */}
        <Flex style={{ padding: '12px 16px' }}>
          <Button
            danger
            icon={<LogoutOutlined />}
            onClick={handleLogout}
            block
          >
            Sign Out
          </Button>
        </Flex>

      </Card>

      {/* ── Integrations card ────────────────────────────────────────────────── */}
      <Card title={<Text strong>Integrations</Text>} styles={{ body: { padding: 0 } }}>
        <Flex justify="space-between" align="center" style={{ padding: '12px 16px' }}>
          <Flex align="center" gap={8}>
            <ApiOutlined style={{ color: token.colorTextSecondary }} />
            <div>
              <Text>Gemini AI</Text>
              <div>
                {geminiKeyConfigured
                  ? <Tag color="success" icon={<CheckCircleOutlined />}>Connected</Tag>
                  : <Tag color="default">Not connected</Tag>}
              </div>
            </div>
          </Flex>
          {geminiKeyConfigured
            ? <Button danger size="small" icon={<DisconnectOutlined />} onClick={handleDisconnectGemini}>Disconnect</Button>
            : <Button type="primary" size="small" onClick={() => setGeminiModalOpen(true)}>Connect</Button>}
        </Flex>
      </Card>

      <Modal
        title="Connect Gemini AI"
        open={geminiModalOpen}
        onCancel={() => { setGeminiModalOpen(false); setGeminiKey(''); }}
        onOk={handleConnectGemini}
        okText="Save"
        confirmLoading={geminiSaving}
        okButtonProps={{ disabled: !geminiKey.trim() }}
      >
        <Input.Password
          placeholder="Enter your Gemini API key"
          value={geminiKey}
          onChange={(e) => setGeminiKey(e.target.value)}
          style={{ marginTop: 8 }}
        />
        <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
          Get your API key at{' '}
          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">
            aistudio.google.com
          </a>
          . Your key is encrypted and stored securely — never shared.
        </Text>
      </Modal>

    </Flex>
  );
}

export default Profile;
