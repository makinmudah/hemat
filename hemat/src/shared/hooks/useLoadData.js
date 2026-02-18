import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { db } from '../services/db';
import { setTransactions, setLoading as setTxLoading } from '../../store/slices/transactionsSlice';
import { setWallets, setLoading as setWalletLoading } from '../../store/slices/walletsSlice';
import { setCategories } from '../../store/slices/categoriesSlice';

export function useLoadData() {
  const dispatch = useDispatch();

  useEffect(() => {
    async function loadData() {
      dispatch(setTxLoading(true));
      dispatch(setWalletLoading(true));

      const transactions = await db.transactions.toArray();
      const wallets = await db.wallets.toArray();
      const categories = await db.categories.toArray();

      dispatch(setTransactions(transactions));
      dispatch(setWallets(wallets));
      dispatch(setCategories(categories));

      dispatch(setTxLoading(false));
      dispatch(setWalletLoading(false));
    }

    loadData();
  }, [dispatch]);
}
