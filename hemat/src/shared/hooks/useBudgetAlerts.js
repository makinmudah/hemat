import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { App } from 'antd';
import { addNotification } from '@/store/slices/notificationsSlice';
import { db } from '@/shared/services/db';

export function useBudgetAlerts() {
  const dispatch = useDispatch();
  const { notification } = App.useApp();
  const transactions = useSelector(state => state.transactions.items);
  const categories = useSelector(state => state.categories.items);

  useEffect(() => {
    async function checkBudgetAlerts() {
      const expenseCategories = categories.filter(
        c => c.type === 'expense' && c.budget > 0 && !c.archived
      );

      // Get all existing budget notifications from IndexedDB
      const existingNotifications = await db.notifications
        .where('type')
        .equals('budget')
        .toArray();

      for (const category of expenseCategories) {
        const spent = transactions
          .filter(t => t.categoryId === category.id)
          .reduce((sum, t) => sum + Math.abs(t.amount), 0);

        const percentage = (spent / category.budget) * 100;

        // Determine which thresholds were crossed
        const thresholds = [];
        if (percentage >= 100) thresholds.push(100);
        else if (percentage >= 90) thresholds.push(90);
        else if (percentage >= 75) thresholds.push(75);

        for (const threshold of thresholds) {
          const alertKey = `budget-${category.id}-${threshold}`;

          // Check if notification already exists in IndexedDB
          const existing = existingNotifications.find(n => {
            // Check by message pattern or stored alertKey
            return n.message && n.message.includes(category.name) && 
                   n.message.includes(`${threshold}`) && n.message.includes('%');
          });

          if (existing) continue; // Skip - already notified

          // Determine notification type and message
          let notificationType = 'info';
          let notificationMessage = '';

          if (threshold === 100) {
            notificationType = 'error';
            notificationMessage = `${category.name} budget exceeded! Spent ${percentage.toFixed(0)}%`;
          } else if (threshold === 90) {
            notificationType = 'warning';
            notificationMessage = `${category.name}: ${percentage.toFixed(0)}% of budget used`;
          } else {
            notificationMessage = `${category.name}: ${percentage.toFixed(0)}% of budget used`;
          }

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
          notification[notificationType]({
            key: alertKey,
            message: threshold === 100 ? 'Budget Exceeded!' : threshold === 90 ? 'Budget Warning' : 'Budget Alert',
            description: notificationMessage,
            placement: 'top',
            duration: threshold === 100 ? 10 : threshold === 90 ? 8 : 5,
          });
        }
      }
    }

    // Only run if we have data
    if (transactions.length > 0 && categories.length > 0) {
      checkBudgetAlerts();
    }
  }, [transactions, categories, dispatch, notification]);
}

export default useBudgetAlerts;
