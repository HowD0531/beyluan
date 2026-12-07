import { randomInt } from 'node:crypto';

// 去掉容易混淆的 0/O、1/I
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const SUFFIX_LENGTH = 6;

/** 產生像 `BL20261207-7K3QX9` 的編號（日期以台灣時區計）。 */
export function generateSerialNo(prefix: string, now = new Date()): string {
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(now)
    .replaceAll('-', '');

  let suffix = '';
  for (let i = 0; i < SUFFIX_LENGTH; i++) {
    suffix += ALPHABET[randomInt(ALPHABET.length)];
  }

  return `${prefix}${date}-${suffix}`;
}
