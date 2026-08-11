// Uygulama genelinde tek şifre politikası: en az 8 karakter, en az bir harf
// ve bir rakam. Üç yerde (kayıt/şifre değiştirme uçları) tutarlı kalsın diye
// tek yerde tanımlı.
export const PASSWORD_POLICY_MESSAGE =
  "Şifre en az 8 karakter olmalı ve en az bir harf ile bir rakam içermeli";

export function isStrongPassword(pw: string): boolean {
  return pw.length >= 8 && /[A-Za-z]/.test(pw) && /[0-9]/.test(pw);
}
