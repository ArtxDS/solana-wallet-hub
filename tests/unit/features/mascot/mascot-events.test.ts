import { describe, it, expect } from 'vitest';
import {
  getReaction,
  formatRemainingCooldown,
  MOOD_PRIORITY,
} from "@/features/mascot/events";
import { MESSAGES } from "@/features/mascot/messages";

describe('Mascot Events & Reactions Mapping', () => {
  it('maps wallet events correctly', () => {
    const connected = getReaction({ type: 'wallet:connected' });
    expect(connected.mood).toBe('happy');
    expect(connected.message).toBe(MESSAGES.CONNECTED);

    const disconnected = getReaction({ type: 'wallet:disconnected' });
    expect(disconnected.mood).toBe('sleepy');
    expect(disconnected.message).toBe(MESSAGES.DISCONNECTED);
  });

  it('maps faucet events correctly', () => {
    expect(getReaction({ type: 'faucet:request' }).mood).toBe('loading');

    const successDefault = getReaction({ type: 'faucet:success' });
    expect(successDefault.mood).toBe('celebrate');
    expect(successDefault.message).toBe('+0.08 SOL');

    const successCustom = getReaction({ type: 'faucet:success', amountSol: 0.5 });
    expect(successCustom.mood).toBe('celebrate');
    expect(successCustom.message).toBe('+0.5 SOL');

    const cooldown = getReaction({ type: 'faucet:cooldown' });
    expect(cooldown.mood).toBe('sleeping');
    expect(cooldown.message).toBe(MESSAGES.FAUCET_COOLDOWN_DEFAULT);

    const rateLimited = getReaction({ type: 'faucet:rate_limited' });
    expect(rateLimited.mood).toBe('confused');
    expect(rateLimited.message).toBe(MESSAGES.FAUCET_RATE_LIMITED);

    const error = getReaction({ type: 'faucet:error' });
    expect(error.mood).toBe('error');
    expect(error.message).toBe(MESSAGES.FAUCET_ERROR);
  });

  it('formats faucet remaining cooldown from retryAt', () => {
    expect(formatRemainingCooldown()).toBe('Come back in 8h');

    const now = Date.now();
    const future7h30m = now + (7 * 60 + 30) * 60 * 1000;
    expect(formatRemainingCooldown(future7h30m)).toBe('Come back in 7h 30m');

    const future45m = now + 45 * 60 * 1000;
    expect(formatRemainingCooldown(future45m)).toBe('Come back in 45m');

    expect(formatRemainingCooldown(now - 1000)).toBe('Come back in 8h');
  });

  it('maps transfer events correctly', () => {
    const invalid = getReaction({ type: 'transfer:invalid_address' });
    expect(invalid.mood).toBe('dizzy');
    expect(invalid.message).toBe(MESSAGES.INVALID_ADDRESS);

    expect(getReaction({ type: 'transfer:sending' }).mood).toBe('loading');

    const confirmed = getReaction({ type: 'transfer:confirmed' });
    expect(confirmed.mood).toBe('celebrate');
    expect(confirmed.message).toBe(MESSAGES.TRANSFER_CONFIRMED);

    const failed = getReaction({ type: 'transfer:failed' });
    expect(failed.mood).toBe('error');
    expect(failed.message).toBe(MESSAGES.TRANSFER_FAILED);

    const highValueMainnet = getReaction({
      type: 'transfer:high_value',
      network: 'mainnet-beta',
    });
    expect(highValueMainnet.mood).toBe('serious');
    expect(highValueMainnet.message).toBe(MESSAGES.MAINNET_WARNING);

    const highValueDevnet = getReaction({
      type: 'transfer:high_value',
      network: 'devnet',
    });
    expect(highValueDevnet.mood).toBe('idle');
  });

  it('maps balance and network events correctly', () => {
    expect(getReaction({ type: 'balance:zero' }).mood).toBe('hungry');
    expect(getReaction({ type: 'balance:increased' }).mood).toBe('happy');
    expect(getReaction({ type: 'balance:low_for_fee' }).mood).toBe('confused');
    expect(getReaction({ type: 'history:new_tx' }).mood).toBe('surprised');

    const netMainnet = getReaction({ type: 'network:changed', network: 'mainnet-beta' });
    expect(netMainnet.mood).toBe('serious');
    expect(netMainnet.message).toBe(MESSAGES.NETWORK_MAINNET);

    const netDevnet = getReaction({ type: 'network:changed', network: 'devnet' });
    expect(netDevnet.mood).toBe('happy');
    expect(netDevnet.message).toBe(MESSAGES.NETWORK_DEVNET);
  });

  it('maps user interactions correctly', () => {
    expect(getReaction({ type: 'ui:poke' }).mood).toBe('dizzy');
    expect(getReaction({ type: 'ui:pet' }).mood).toBe('happy');
  });
});

describe('Mood Priority & Parameters', () => {
  it('enforces expected priority ranking', () => {
    expect(MOOD_PRIORITY.error).toBeGreaterThan(MOOD_PRIORITY.celebrate);
    expect(MOOD_PRIORITY.celebrate).toBeGreaterThan(MOOD_PRIORITY.loading);
    expect(MOOD_PRIORITY.loading).toBeGreaterThan(MOOD_PRIORITY.surprised);
    expect(MOOD_PRIORITY.surprised).toBeGreaterThan(MOOD_PRIORITY.confused);
    expect(MOOD_PRIORITY.confused).toBeGreaterThan(MOOD_PRIORITY.happy);
    expect(MOOD_PRIORITY.happy).toBeGreaterThan(MOOD_PRIORITY.serious);
    expect(MOOD_PRIORITY.serious).toBeGreaterThan(MOOD_PRIORITY.idle);
  });

});

