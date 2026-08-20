export function questionsForDuration(durationMinutes: number): number {
  if (durationMinutes <= 10) return 4;
  if (durationMinutes <= 20) return 7;
  return 10;
}
