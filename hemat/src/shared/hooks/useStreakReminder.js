import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { addNotification } from '@/store/slices/notificationsSlice';
import { db } from '@/shared/services/db';

export function useStreakReminder() {
  const dispatch = useDispatch();
  const transactions = useSelector(state => state.transactions.items);
  const profile = useSelector(state => state.profile);

  useEffect(() => {
    async function checkStreakReminder() {
      // Skip if streak reminders are disabled
      if (!profile.notificationPrefs?.streakReminders) return;

      // Check if any transaction exists for today
      const today = new Date().toISOString().split('T')[0];
      const hasTransactionToday = transactions.some(t => t.date === today);

      if (hasTransactionToday) return;

      // Check if a streak reminder already exists for today
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const existingReminders = await db.notifications
        .where('type')
        .equals('streak')
        .toArray();

      const alreadyRemindedToday = existingReminders.some(
        n => new Date(n.createdAt) >= todayStart
      );

      if (alreadyRemindedToday) return;

      // Create streak reminder notification
      const notificationRecord = {
        type: 'streak',
        message: "Don't break your streak! Log a transaction today.",
        read: false,
        createdAt: new Date().toISOString(),
      };

      const id = await db.notifications.add(notificationRecord);
      notificationRecord.id = id;

      dispatch(addNotification(notificationRecord));
    }

    // Only run after transactions are loaded (not empty array on initial load)
    if (transactions.length >= 0 && profile.id) {
      checkStreakReminder();
    }
  }, [transactions, profile, dispatch]);
}

export default useStreakReminder;
