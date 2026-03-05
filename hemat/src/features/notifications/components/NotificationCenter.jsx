import { useSelector, useDispatch } from "react-redux";
import {
  Drawer,
  List,
  Typography,
  Flex,
  Button,
  Empty,
  Tag,
  theme,
} from "antd";
import {
  BellOutlined,
  CheckOutlined,
  DollarOutlined,
  FireOutlined,
} from "@ant-design/icons";
import { useResponsive } from "@/shared/hooks/useResponsive";
import { markAsRead, markAllAsRead } from "@/store/slices/notificationsSlice";
import { db } from "@/shared/services/db";

const { Text } = Typography;

// Relative time formatter
function getRelativeTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

// Icon by notification type
function getNotificationIcon(type) {
  switch (type) {
    case "budget":
      return <DollarOutlined style={{ fontSize: 18 }} />;
    case "streak":
      return <FireOutlined style={{ fontSize: 18 }} />;
    default:
      return <BellOutlined style={{ fontSize: 18 }} />;
  }
}

// Color by notification type
function getNotificationColor(type) {
  switch (type) {
    case "budget":
      return "warning";
    case "streak":
      return "error";
    default:
      return "default";
  }
}

export function NotificationCenter({ open, onClose }) {
  const { token } = theme.useToken();
  const { isMobile } = useResponsive();
  const dispatch = useDispatch();
  const notifications = useSelector((state) => state.notifications.items);

  const handleMarkAsRead = async (id) => {
    dispatch(markAsRead(id));
    await db.notifications.update(id, { read: true });
  };

  const handleMarkAllAsRead = async () => {
    dispatch(markAllAsRead());
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    for (const id of unreadIds) {
      await db.notifications.update(id, { read: true });
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <Drawer
      title={
        <Flex justify="space-between" align="center">
          <span>Notifications</span>
          {unreadCount > 0 && (
            <Button
              type="link"
              size="small"
              icon={<CheckOutlined />}
              onClick={handleMarkAllAsRead}
            >
              Mark all read
            </Button>
          )}
        </Flex>
      }
      placement="right"
      onClose={onClose}
      open={open}
      size={320}
      rootStyle={isMobile ? { top: 48 } : undefined}
    >
      {notifications.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No notifications yet"
        />
      ) : (
        <List
          dataSource={notifications}
          renderItem={(item) => (
            <List.Item
              onClick={() => !item.read && handleMarkAsRead(item.id)}
              style={{
                cursor: item.read ? "default" : "pointer",
                padding: "12px 0",
                background: item.read
                  ? "transparent"
                  : token.colorFillQuaternary,
                borderRadius: 8,
                marginBottom: 8,
                borderLeft: item.read
                  ? "none"
                  : `3px solid ${token.colorPrimary}`,
              }}
            >
              <Flex
                vertical
                gap={4}
                style={{ width: "100%", padding: "0 12px" }}
              >
                <Flex justify="space-between" align="center">
                  <Flex align="center" gap={8}>
                    <div style={{ color: token.colorTextSecondary }}>
                      {getNotificationIcon(item.type)}
                    </div>
                    <Tag
                      color={getNotificationColor(item.type)}
                      style={{ margin: 0 }}
                    >
                      {item.type}
                    </Tag>
                  </Flex>
                  <Text type="secondary" style={{ fontSize: 11 }}>
                    {getRelativeTime(item.createdAt)}
                  </Text>
                </Flex>
                <Text
                  style={{
                    fontWeight: item.read ? 400 : 600,
                    marginTop: 4,
                  }}
                >
                  {item.message}
                </Text>
              </Flex>
            </List.Item>
          )}
        />
      )}
    </Drawer>
  );
}

export default NotificationCenter;
