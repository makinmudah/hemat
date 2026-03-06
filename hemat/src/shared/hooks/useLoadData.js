import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { db } from '../services/db';
import { walletApi } from '../services/walletApi';
import { categoryApi } from '../services/categoryApi';
import { transactionApi } from '../services/transactionApi';
import { profileApi } from '../services/profileApi';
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
  geminiKeyConfigured: false,
  geminiKeyUpdatedAt: null,
};

/**
 * Tracks which Redux slices have been migrated from Dexie → REST API.
 * Add a slice name here when its API story is complete to skip Dexie hydration.
 * Migration order: wallets → categories → transactions → profile
 */
const MIGRATED_SLICES = ['wallets', 'categories', 'transactions', 'profile'];

export function useLoadData() {
  const dispatch = useDispatch();

  useEffect(() => {
    async function loadData() {
      dispatch(setTxLoading(true));
      dispatch(setWalletLoading(true));

      // ── Transactions (migrated to REST API) ─────────────────────────────
      if (MIGRATED_SLICES.includes('transactions')) {
        try {
          const transactions = await transactionApi.getAll();
          if (transactions) dispatch(setTransactions(transactions));
        } catch (err) {
          console.error('Failed to load transactions from API:', err);
        }
      } else {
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
        dispatch(setTransactions(transactionsWithItems));
      }

      // ── Wallets (migrated to REST API) ───────────────────────────────────
      if (MIGRATED_SLICES.includes('wallets')) {
        try {
          const wallets = await walletApi.getAll();
          if (wallets) dispatch(setWallets(wallets));
        } catch (err) {
          console.error('Failed to load wallets from API:', err);
        }
      } else {
        const wallets = await db.wallets.toArray();
        dispatch(setWallets(wallets));
      }

      // ── Categories (migrated to REST API) ─────────────────────────────────
      if (MIGRATED_SLICES.includes('categories')) {
        try {
          const categories = await categoryApi.getAll();
          if (categories) dispatch(setCategories(categories));
        } catch (err) {
          console.error('Failed to load categories from API:', err);
        }
      } else {
        const categories = await db.categories.toArray();
        dispatch(setCategories(categories));
      }

      // ── Profile (migrated to REST API) ──────────────────────────────────
      if (MIGRATED_SLICES.includes('profile')) {
        try {
          const profile = await profileApi.get();
          if (profile) dispatch(setProfile(profile));
        } catch (err) {
          console.error('Failed to load profile from API:', err);
        }
      } else {
        let profile = await db.userProfile.get(1);
        if (!profile) {
          await db.userProfile.add(DEFAULT_PROFILE);
          profile = DEFAULT_PROFILE;
        }
        if (typeof profile.notificationPrefs === 'string') {
          profile.notificationPrefs = JSON.parse(profile.notificationPrefs);
        }
        dispatch(setProfile(profile));
      }

      // ── Notifications (always from Dexie for now) ─────────────────────────
      const notifications = await db.notifications.orderBy('createdAt').reverse().toArray();
      dispatch(setNotifications(notifications));

      dispatch(setTxLoading(false));
      dispatch(setWalletLoading(false));
    }

    loadData();
  }, [dispatch]);
}
