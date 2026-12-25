import { ServiceError } from "@/services/errors";

export type FaucetRequestErrorCode =
  | "UNAVAILABLE"
  | "COOLDOWN"
  | "IP_RATE_LIMIT"
  | "BALANCE_TOO_HIGH"
  | "FAUCET_LOW_FUNDS"
  | "SEND_FAILED"
  | "CONFIRMATION_UNKNOWN";

export class FaucetRequestError extends ServiceError {
  constructor(
    message: string,
    public readonly code: FaucetRequestErrorCode,
    public readonly status: number,
  ) {
    super(message, status, code);
    this.name = "FaucetRequestError";
  }
}
