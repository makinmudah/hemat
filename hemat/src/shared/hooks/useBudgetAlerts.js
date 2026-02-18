import { useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { notification } from 'antd';
import { addNotification } from '@/store/slices/notificationsSlice';
import { db } from '@/shared/services/db';

export function useBudgetAlerts() {
  const dispatch = useDispatch();
  const transactions = useSelector(state => state.transactions.items);
  const categories = useSelector(state => state.categories.items);

  // Track which thresholds have been alerted to prevent duplicates
  const alertedRef = useRef(new Set());

  useEffect(() => {
    const expenseCategories = categories.filter(c => c.type === 'expense' && c.budget > 0 && !c.archived);

    expenseCategories.forEach(async (category) => {
      const spent = transactions
        .filter(t => t.categoryId === category.id)
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);

      const percentage = (spent / category.budget) * 100;

      // Determine which threshold was crossed
      let threshold = null;
      let notificationType = null;
      let notificationMessage = null;

      if (percentage >= 100) {
        threshold = 100;
        notificationType = 'error';
        notificationMessage = `${category.name} budget exceeded! Spent ${percentage.toFixed(0)}%`;
      } else if (percentage >= 90) {
        threshold = 90;
        notificationType = 'warning';
        notificationMessage = `${category.name}: ${percentage.toFixed(0)}% of budget used`;
      } else if (percentage >= 75) {
        threshold = 75;
        notificationType = 'info';
        notificationMessage = `${category.name}: ${percentage.toFixed(0)}% of budget used`;
      }

      if (threshold === null) return;

      const alertKey = `budget-${category.id}-${threshold}`;

      // Skip if already alerted for this threshold
      if (alertedRef.current.has(alertKey)) return;

      // Mark as alerted
      alertedRef.current.add(alertKey);

      // Create persistent notification record
      const notificationRecord = {
        type: 'budget',
        message: notificationMessage,
        read: false,
        createdAt: new Date().toISOString(),
      };

      // Save to IndexedDB and get the ID
      const id = await db.notifications.add(notificationRecord);
      notificationRecord.id = id;

      // Dispatch to Redux
      dispatch(addNotification(notificationRecord));

      // Show transient Ant Design notification for immediate feedback
      const antdKey = `budget-alert-${category.id}`;
      notification[notificationType]({
        key: antdKey,
        message: threshold === 100 ? 'Budget Exceeded!' : threshold === 90 ? 'Budget Warning' : 'Budget Alert',
        description: notificationMessage,
        placement: 'top',
        duration: threshold === 100 ? 10 : threshold === 90 ? 8 : 5,
      });
    });
  }, [transactions, categories, dispatch]);
}

export default useBudgetAlerts;
