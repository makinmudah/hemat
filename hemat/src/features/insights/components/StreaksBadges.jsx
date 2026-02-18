import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Card, Typography, Flex, Badge, Progress, Modal, List, theme } from 'antd';
import { TrophyOutlined, FireOutlined, StarOutlined, CheckCircleOutlined, LockOutlined } from '@ant-design/icons';

const { Text, Title } = Typography;

const BADGES = [
  { id: 'first_rating', name: 'First Rating', description: 'Rate your first transaction', icon: <StarOutlined />, requirement: 1, type: 'ratings' },
  { id: 'rating_streak_3', name: 'Getting Started', description: 'Rate 3 transactions in a row', icon: <FireOutlined />, requirement: 3, type: 'streak' },
  { id: 'rating_streak_7', name: 'On Fire', description: 'Rate 7 transactions in a row', icon: <FireOutlined />, requirement: 7, type: 'streak' },
  { id: 'rating_streak_30', name: 'Budget Master', description: 'Rate 30 transactions in a row', icon: <FireOutlined />, requirement: 30, type: 'streak' },
  { id: 'high_rater', name: 'High Rater', description: 'Rate 10 transactions', icon: <TrophyOutlined />, requirement: 10, type: 'ratings' },
  { id: 'critic', name: 'Critic', description: 'Rate 50 transactions', icon: <TrophyOutlined />, requirement: 50, type: 'ratings' },
];

export function StreaksBadges() {
  const { token } = theme.useToken();
  const transactions = useSelector(state => state.transactions.items);
  const [showModal, setShowModal] = useState(false);

  const ratedTransactions = transactions.filter(t => t.rating && t.rating > 0);
  const totalRatings = ratedTransactions.length;

  const calculateStreak = () => {
    const sortedTransactions = [...transactions]
      .filter(t => t.rating && t.rating > 0)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    for (let i = 0; i < sortedTransactions.length; i++) {
      const txDate = new Date(sortedTransactions[i].date);
      txDate.setHours(0, 0, 0, 0);
      
      const expectedDate = new Date(today);
      expectedDate.setDate(today.getDate() - i);
      
      if (txDate.getTime() === expectedDate.getTime()) {
        streak++;
      } else {
        break;
      }
    }
    
    return streak;
  };

  const currentStreak = calculateStreak();
  
  const unlockedBadges = BADGES.filter(badge => {
    if (badge.type === 'ratings') {
      return totalRatings >= badge.requirement;
    } else if (badge.type === 'streak') {
      return currentStreak >= badge.requirement;
    }
    return false;
  });

  const nextBadge = BADGES.find(badge => {
    if (badge.type === 'ratings') {
      return totalRatings < badge.requirement;
    } else if (badge.type === 'streak') {
      return currentStreak < badge.requirement;
    }
    return false;
  });

  const progressToNext = nextBadge ? (
    nextBadge.type === 'ratings' 
      ? (totalRatings / nextBadge.requirement) * 100 
      : (currentStreak / nextBadge.requirement) * 100
  ) : 100;

  return (
    <>
      <Card 
        hoverable 
        onClick={() => setShowModal(true)}
        style={{ marginBottom: 16 }}
      >
        <Flex justify="space-between" align="center">
          <div>
            <Text type="secondary">Streak</Text>
            <div style={{ fontSize: 24, fontWeight: 'bold' }}>
              <FireOutlined style={{ color: currentStreak > 0 ? token.colorError : token.colorTextDisabled }} /> {currentStreak} days
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <Text type="secondary">Badges</Text>
            <div style={{ fontSize: 24, fontWeight: 'bold' }}>
              <TrophyOutlined style={{ color: token.colorWarning }} /> {unlockedBadges.length}/{BADGES.length}
            </div>
          </div>
        </Flex>
        
        {nextBadge && (
          <div style={{ marginTop: 16 }}>
            <Text type="secondary">Next: {nextBadge.name}</Text>
            <Progress 
              percent={Math.min(progressToNext, 100)} 
              size="small" 
              showInfo={false}
              strokeColor={token.colorWarning}
            />
          </div>
        )}
      </Card>

      <Modal
        title={
          <Flex align="center" gap={8}>
            <TrophyOutlined style={{ color: token.colorWarning }} />
            Badges & Streaks
          </Flex>
        }
        open={showModal}
        onCancel={() => setShowModal(false)}
        footer={null}
        width={400}
      >
        <Card size="small" style={{ marginBottom: 16, background: '#fff7e6' }}>
          <Flex justify="space-between" align="center">
            <div>
              <Text strong>Current Streak</Text>
              <div style={{ fontSize: 20 }}>
                <FireOutlined style={{ color: token.colorError }} /> {currentStreak} days
              </div>
            </div>
            <div>
              <Text strong>Total Ratings</Text>
              <div style={{ fontSize: 20 }}>
                <StarOutlined style={{ color: token.colorWarning }} /> {totalRatings}
              </div>
            </div>
          </Flex>
        </Card>

        <List
          dataSource={BADGES}
          renderItem={(badge) => {
            const isUnlocked = unlockedBadges.some(b => b.id === badge.id);
            return (
              <List.Item>
                <Flex align="center" gap={12} style={{ width: '100%' }}>
                  <div style={{ 
                    fontSize: 24, 
                    color: isUnlocked ? token.colorWarning : token.colorTextDisabled,
                    opacity: isUnlocked ? 1 : 0.5
                  }}>
                    {isUnlocked ? badge.icon : <LockOutlined />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <Text strong={isUnlocked}>{badge.name}</Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 12 }}>{badge.description}</Text>
                  </div>
                  {isUnlocked && <Badge status="success" />}
                </Flex>
              </List.Item>
            );
          }}
        />
      </Modal>
    </>
  );
}

export default StreaksBadges;
