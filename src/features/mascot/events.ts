import { MESSAGES } from './messages';

export type MascotMood =
  | 'idle'
  | 'happy'
  | 'celebrate'
  | 'loading'
  | 'sleepy'
  | 'sleeping'
  | 'error'
  | 'confused'
  | 'serious'
  | 'surprised'
  | 'dizzy'
  | 'hungry'
  | 'greeting';

export type MascotEvent =
  | { type: 'wallet:connected' }
  | { type: 'wallet:disconnected' }
  | { type: 'faucet:request' }
  | { type: 'faucet:success'; amountSol?: number }
  | { type: 'faucet:cooldown'; retryAt?: number }
  | { type: 'faucet:rate_limited' }
  | { type: 'faucet:error' }
  | { type: 'transfer:invalid_address' }
  | { type: 'transfer:sending' }
  | { type: 'transfer:confirmed' }
  | { type: 'transfer:failed' }
  | { type: 'transfer:high_value'; network: 'devnet' | 'mainnet-beta' }
  | { type: 'balance:zero' }
  | { type: 'balance:increased' }
  | { type: 'balance:low_for_fee' }
  | { type: 'history:new_tx' }
  | { type: 'network:changed'; network: 'devnet' | 'mainnet-beta' }
  | { type: 'ui:poke' }
  | { type: 'ui:pet' };

export type MascotReaction = {
  mood: MascotMood;
  message?: string;
  durationMs?: number;
};

export const MOOD_PRIORITY: Record<MascotMood, number> = {
  error: 80,
  celebrate: 70,
  loading: 60,
  surprised: 50,
  confused: 40,
  dizzy: 40,
  happy: 30,
  serious: 20,
  hungry: 10,
  sleepy: 10,
  sleeping: 5,
  idle: 0,
  greeting: 30,
};

export function formatRemainingCooldown(retryAt?: number): string {
  if (!retryAt) return MESSAGES.FAUCET_COOLDOWN_DEFAULT;
  const diffMs = retryAt - Date.now();
  if (diffMs <= 0) return MESSAGES.FAUCET_COOLDOWN_DEFAULT;
  const totalMinutes = Math.ceil(diffMs / (1000 * 60));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0 && mins > 0) {
    return `Come back in ${hours}h ${mins}m`;
  }
  if (hours > 0) {
    return `Come back in ${hours}h`;
  }
  return `Come back in ${mins}m`;
}

export function getReaction(event: MascotEvent): MascotReaction {
  switch (event.type) {
    case 'wallet:connected':
      return { mood: 'happy', message: MESSAGES.CONNECTED, durationMs: 2500 };
    case 'wallet:disconnected':
      return { mood: 'sleepy', message: MESSAGES.DISCONNECTED, durationMs: 2500 };
    case 'faucet:request':
      return { mood: 'loading' };
    case 'faucet:success':
      return {
        mood: 'celebrate',
        message: event.amountSol !== undefined ? `+${event.amountSol} SOL` : MESSAGES.FAUCET_SUCCESS,
        durationMs: 3000,
      };
    case 'faucet:cooldown':
      return {
        mood: 'sleeping',
        message: formatRemainingCooldown(event.retryAt),
        durationMs: 3000,
      };
    case 'faucet:rate_limited':
      return { mood: 'confused', message: MESSAGES.FAUCET_RATE_LIMITED, durationMs: 3000 };
    case 'faucet:error':
      return { mood: 'error', message: MESSAGES.FAUCET_ERROR, durationMs: 3000 };
    case 'transfer:invalid_address':
      return { mood: 'dizzy', message: MESSAGES.INVALID_ADDRESS, durationMs: 3000 };
    case 'transfer:sending':
      return { mood: 'loading' };
    case 'transfer:confirmed':
      return { mood: 'celebrate', message: MESSAGES.TRANSFER_CONFIRMED, durationMs: 3000 };
    case 'transfer:failed':
      return { mood: 'error', message: MESSAGES.TRANSFER_FAILED, durationMs: 3000 };
    case 'transfer:high_value':
      return event.network === 'mainnet-beta'
        ? { mood: 'serious', message: MESSAGES.MAINNET_WARNING, durationMs: 4000 }
        : { mood: 'idle' };
    case 'balance:zero':
      return { mood: 'hungry', message: MESSAGES.BALANCE_ZERO };
    case 'balance:increased':
      return { mood: 'happy', durationMs: 2500 };
    case 'balance:low_for_fee':
      return { mood: 'confused', message: MESSAGES.BALANCE_LOW_FEE, durationMs: 3000 };
    case 'history:new_tx':
      return { mood: 'surprised', durationMs: 1500 };
    case 'network:changed':
      return {
        mood: event.network === 'mainnet-beta' ? 'serious' : 'happy',
        message: event.network === 'mainnet-beta' ? MESSAGES.NETWORK_MAINNET : MESSAGES.NETWORK_DEVNET,
        durationMs: 3000,
      };
    case 'ui:poke':
      return { mood: 'dizzy', durationMs: 2500 };
    case 'ui:pet':
      return { mood: 'happy', durationMs: 2500 };
  }
}

