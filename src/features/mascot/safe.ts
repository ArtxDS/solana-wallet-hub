export function safely(action: () => void): void {
  try {
    action();
  } catch {
  }
}
