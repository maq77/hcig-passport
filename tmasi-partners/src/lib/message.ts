// The prefilled WhatsApp message, approved 2026-11-22 ("as it was before": Sofia's first line + the brief's code).
export const WA_NUMBER_DISPLAY = "+382 68 939 565";
export const MSG_LINE1 = "TMASI MEDICAL ASSISTANCE REQUEST";

export function refLine(code: string): string {
  return `REF: ${code.toUpperCase()}`;
}

export function waText(code: string): string {
  return `${MSG_LINE1}\n${refLine(code)}`;
}
