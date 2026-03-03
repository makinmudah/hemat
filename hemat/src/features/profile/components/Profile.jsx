import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, Typography, Flex, Switch, Button, Divider, Input, message, theme, Popconfirm } from 'antd';
import { EditOutlined, BellOutlined, CheckOutlined, CloseOutlined, SyncOutlined } from '@ant-design/icons';
import { toggleTheme } from '@/store/slices/themeSlice';
import { updateProfile } from '@/store/slices/profileSlice';
import { setWallets } from '@/store/slices/walletsSlice';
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

  // Recalculate all wallet balances from transactions
  const handleRecalculateBalances = async () => {
    try {
      const wallets = await db.wallets.toArray();
      const transactions = await db.transactions.toArray();

      const updatedWallets = wallets.map(wallet => {
        // Use initialBalance if available, otherwise use current balance as initial
        // This handles existing wallets created before the initialBalance field was added
        const initialBalance = wallet.initialBalance ?? wallet.balance;

        // Calculate balance from initial + all transactions
        let balance = initialBalance;

        transactions
          .filter(t => t.walletId === wallet.id)
          .forEach(t => {
            // Transaction amounts: positive for income, negative for expense
            balance += t.amount;
          });

        return { ...wallet, initialBalance, balance };
      });

      // Update all wallets in database
      for (const wallet of updatedWallets) {
        await db.wallets.update(wallet.id, { 
          initialBalance: wallet.initialBalance, 
          balance: wallet.balance 
        });
      }

      // Update Redux state
      dispatch(setWallets(updatedWallets));

      message.success('Wallet balances recalculated successfully');
    } catch (error) {
      console.error('Failed to recalculate balances:', error);
      message.error('Failed to recalculate balances');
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

        <Divider style={{ margin: 0 }} />

        {/* Recalculate balances */}
        <Flex
          justify="space-between"
          align="center"
          style={{ padding: '12px 16px' }}
        >
          <Flex vertical gap={2}>
            <Flex align="center" gap={8}>
              <SyncOutlined style={{ color: token.colorTextSecondary }} />
              <Text>Recalculate Balances</Text>
            </Flex>
            <Text type="secondary" style={{ fontSize: 11 }}>
              Fix wallet balances from transaction history
            </Text>
          </Flex>
          <Popconfirm
            title="Recalculate all wallet balances?"
            description="This will recompute balances from all transactions. Use if balances appear incorrect."
            onConfirm={handleRecalculateBalances}
            okText="Recalculate"
            cancelText="Cancel"
          >
            <Button size="small" style={{ minWidth: 44, minHeight: 44 }}>Fix</Button>
          </Popconfirm>
        </Flex>
      </Card>

    </Flex>
  );
}

export default Profile;
