import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { notification } from 'antd';

export function useBudgetAlerts() {
  const transactions = useSelector(state => state.transactions.items);
  const categories = useSelector(state => state.categories.items);

  useEffect(() => {
    const expenseCategories = categories.filter(c => c.type === 'expense' && c.budget > 0 && !c.archived);
    
    expenseCategories.forEach(category => {
      const spent = transactions
        .filter(t => t.categoryId === category.id)
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);
      
      const percentage = (spent / category.budget) * 100;
      const key = `budget-alert-${category.id}`;
      
      if (percentage >= 100) {
        notification.error({
          key,
          message: 'Budget Exceeded!',
          description: `${category.name} budget has been exceeded. Spent: Rp ${spent.toLocaleString('id-ID')} / Rp ${category.budget.toLocaleString('id-ID')}`,
          placement: 'top',
          duration: 10,
        });
      } else if (percentage >= 90) {
        notification.warning({
          key,
          message: 'Budget Warning',
          description: `${category.name}: ${percentage.toFixed(0)}% of budget used`,
          placement: 'top',
          duration: 8,
        });
      } else if (percentage >= 75) {
        notification.info({
          key,
          message: 'Budget Alert',
          description: `${category.name}: ${percentage.toFixed(0)}% of budget used`,
          placement: 'top',
          duration: 5,
        });
      }
    });
  }, [transactions, categories]);
}

export default useBudgetAlerts;
