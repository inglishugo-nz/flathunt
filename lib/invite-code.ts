import { customAlphabet } from "nanoid";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const inner = customAlphabet(alphabet, 6);

export function newInviteCode() {
  const raw = inner();
  return `${raw.slice(0, 3)}-${raw.slice(3)}`;
}

export function isValidInviteCode(code: string) {
  return /^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(code.trim().toUpperCase());
}

export function normaliseInviteCode(code: string) {
  return code.trim().toUpperCase();
}
