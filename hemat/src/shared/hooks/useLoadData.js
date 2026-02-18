import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { db } from '../services/db';
import { setTransactions } from '../../store/slices/transactionsSlice';
import { setWallets } from '../../store/slices/walletsSlice';
import { setCategories } from '../../store/slices/categoriesSlice';

export function useLoadData() {
  const dispatch = useDispatch();

  useEffect(() => {
    async function loadData() {
      const transactions = await db.transactions.toArray();
      const wallets = await db.wallets.toArray();
      const categories = await db.categories.toArray();

      dispatch(setTransactions(transactions));
      dispatch(setWallets(wallets));
      dispatch(setCategories(categories));
    }

    loadData();
  }, [dispatch]);
}
