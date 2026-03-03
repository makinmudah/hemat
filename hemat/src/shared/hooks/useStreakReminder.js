import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { addNotification } from '@/store/slices/notificationsSlice';
import { db } from '@/shared/services/db';

export function useStreakReminder() {
  const dispatch = useDispatch();
  const transactions = useSelector(state => state.transactions.items);
  const loading = useSelector(state => state.transactions.loading);
  const profile = useSelector(state => state.profile);

  useEffect(() => {
    async function checkStreakReminder() {
      // Skip if streak reminders are disabled
      if (!profile.notificationPrefs?.streakReminders) return;

      // Check if any transaction exists for today
      const today = new Date().toISOString().split('T')[0];
      const hasTransactionToday = transactions.some(t => t.date === today);

      if (hasTransactionToday) return;

      // Use a key based on the date for deduplication
      const reminderKey = `streak-${today}`;

      // Check if a streak reminder already exists for today by key
      const existingReminder = await db.notifications
        .where('key')
        .equals(reminderKey)
        .first();

      if (existingReminder) return;

      // Create streak reminder notification with key
      const notificationRecord = {
        key: reminderKey,
        type: 'streak',
        message: "Don't break your streak! Log a transaction today.",
        read: false,
        createdAt: new Date().toISOString(),
      };

      const id = await db.notifications.add(notificationRecord);
      notificationRecord.id = id;

      dispatch(addNotification(notificationRecord));
    }

    // Only run after transactions have finished loading from IndexedDB
    if (!loading && profile.id) {
      checkStreakReminder();
    }
  }, [transactions, loading, profile, dispatch]);
}

export default useStreakReminder;
