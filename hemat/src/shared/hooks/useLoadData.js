import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { db } from '../services/db';
import { setTransactions, setLoading as setTxLoading } from '../../store/slices/transactionsSlice';
import { setWallets, setLoading as setWalletLoading } from '../../store/slices/walletsSlice';
import { setCategories } from '../../store/slices/categoriesSlice';
import { setProfile } from '../../store/slices/profileSlice';
import { setNotifications } from '../../store/slices/notificationsSlice';

const DEFAULT_PROFILE = {
  id: 1,
  displayName: 'User',
  avatar: '👤',
  currencyPref: 'IDR',
  notificationPrefs: { streakReminders: true },
};

export function useLoadData() {
  const dispatch = useDispatch();

  useEffect(() => {
    async function loadData() {
      dispatch(setTxLoading(true));
      dispatch(setWalletLoading(true));

      const transactions = await db.transactions.toArray();

      const allReceiptItems = await db.receiptItems.toArray();
      const itemsByTxId = allReceiptItems.reduce((acc, item) => {
        if (!acc[item.transactionId]) acc[item.transactionId] = [];
        acc[item.transactionId].push(item);
        return acc;
      }, {});
      const transactionsWithItems = transactions.map(tx => ({
        ...tx,
        items: itemsByTxId[tx.id] || [],
      }));

      const wallets = await db.wallets.toArray();
      const categories = await db.categories.toArray();

      dispatch(setTransactions(transactionsWithItems));
      dispatch(setWallets(wallets));
      dispatch(setCategories(categories));

      // Load or create user profile
      let profile = await db.userProfile.get(1);
      if (!profile) {
        await db.userProfile.add(DEFAULT_PROFILE);
        profile = DEFAULT_PROFILE;
      }
      // Parse notificationPrefs if stored as JSON string
      if (typeof profile.notificationPrefs === 'string') {
        profile.notificationPrefs = JSON.parse(profile.notificationPrefs);
      }
      dispatch(setProfile(profile));

      // Load notifications (sorted by createdAt desc)
      const notifications = await db.notifications.orderBy('createdAt').reverse().toArray();
      dispatch(setNotifications(notifications));

      dispatch(setTxLoading(false));
      dispatch(setWalletLoading(false));
    }

    loadData();
  }, [dispatch]);
}
