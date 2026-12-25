"use client";

import { useEffect, useRef } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useSolanaNetwork } from '@/providers/SolanaProvider';
import { useSolanaBalance } from '@/hooks/useSolanaBalance';
import { useTransactionHistory } from '@/hooks/useTransactionHistory';
import { useMascot } from './useMascot';
import type { SolanaNetwork } from '@/lib/solana/config';

const LOW_FEE_THRESHOLD_SOL = 0.001;

let globalActiveListenerId = 0;
let currentPrimaryListenerId = 0;

export function useMascotWalletEvents() {
  const { emit } = useMascot();
  const { connected } = useWallet();
  const { network } = useSolanaNetwork();
  const { balance } = useSolanaBalance();
  const { history } = useTransactionHistory();

  const listenerIdRef = useRef<number>(0);
  const isPrimaryRef = useRef(false);

  const prevConnectedRef = useRef<boolean | null>(null);
  const prevNetworkRef = useRef<SolanaNetwork | null>(null);
  const prevBalanceRef = useRef<number | null | undefined>(undefined);
  const isFirstBalanceLoadRef = useRef(true);
  const prevSignaturesRef = useRef<Set<string>>(new Set());
  const suppressDerivedEventsRef = useRef(false);
  const isFirstHistoryLoadRef = useRef(true);

  useEffect(() => {
    const id = ++globalActiveListenerId;
    listenerIdRef.current = id;
    if (currentPrimaryListenerId === 0) {
      currentPrimaryListenerId = id;
      isPrimaryRef.current = true;
    }

    return () => {
      if (currentPrimaryListenerId === id) {
        currentPrimaryListenerId = 0;
      }
    };
  }, []);

  useEffect(() => {
    if (currentPrimaryListenerId !== 0 && currentPrimaryListenerId !== listenerIdRef.current) {
      return;
    }

    if (prevConnectedRef.current === null) {
      prevConnectedRef.current = connected;
      return;
    }

    if (connected && !prevConnectedRef.current) {
      emit({ type: 'wallet:connected' });
    } else if (!connected && prevConnectedRef.current) {
      emit({ type: 'wallet:disconnected' });
    }

    prevConnectedRef.current = connected;
  }, [connected, emit]);

  useEffect(() => {
    if (currentPrimaryListenerId !== 0 && currentPrimaryListenerId !== listenerIdRef.current) {
      return;
    }

    if (prevNetworkRef.current === null) {
      prevNetworkRef.current = network;
      return;
    }

    if (network !== prevNetworkRef.current) {
      suppressDerivedEventsRef.current = true;
      window.setTimeout(() => {
        suppressDerivedEventsRef.current = false;
      }, 2000);
      emit({ type: 'network:changed', network: network as 'devnet' | 'mainnet-beta' });
    }

    prevNetworkRef.current = network;
  }, [network, emit]);

  useEffect(() => {
    if (currentPrimaryListenerId !== 0 && currentPrimaryListenerId !== listenerIdRef.current) {
      return;
    }

    if (suppressDerivedEventsRef.current) {
      if (balance === null) prevBalanceRef.current = null;
      else {
        isFirstBalanceLoadRef.current = false;
        prevBalanceRef.current = balance;
      }
      return;
    }

    if (balance === null && prevBalanceRef.current === undefined) {
      prevBalanceRef.current = null;
      return;
    }

    if (balance === null) {
      prevBalanceRef.current = null;
      return;
    }

    if (isFirstBalanceLoadRef.current) {
      isFirstBalanceLoadRef.current = false;
      prevBalanceRef.current = balance;
      return;
    }

    const prev = prevBalanceRef.current;
    if (typeof prev === 'number' && balance > prev) {
      emit({ type: 'balance:increased' });
    }

    if (balance === 0) {
      emit({ type: 'balance:zero' });
    } else if (balance > 0 && balance < LOW_FEE_THRESHOLD_SOL) {
      emit({ type: 'balance:low_for_fee' });
    }

    prevBalanceRef.current = balance;
  }, [balance, emit]);

  useEffect(() => {
    if (currentPrimaryListenerId !== 0 && currentPrimaryListenerId !== listenerIdRef.current) {
      return;
    }

    if (suppressDerivedEventsRef.current) {
      prevSignaturesRef.current = new Set(history.map((h) => h.signature));
      isFirstHistoryLoadRef.current = false;
      return;
    }

    if (history.length === 0) {
      if (!isFirstHistoryLoadRef.current) {
        prevSignaturesRef.current = new Set();
      }
      return;
    }

    if (isFirstHistoryLoadRef.current) {
      isFirstHistoryLoadRef.current = false;
      prevSignaturesRef.current = new Set(history.map((h) => h.signature));
      return;
    }

    const newTransactions = history.filter((h) => !prevSignaturesRef.current.has(h.signature));
    if (newTransactions.length > 0) {
      emit({ type: 'history:new_tx' });
    }

    prevSignaturesRef.current = new Set(history.map((h) => h.signature));
  }, [history, emit]);
}

