# Fastest Log Secret Redactor: Mask PII & Keys

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/shieui/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/shieui/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

`main.ts` (Node 22, standard library only) reads the one `.in` log in the
input directory and writes the sanitized `.out` file: API keys become
`[KEY]`, then email addresses become `[EMAIL]`, then 16-digit card
sequences become `[CARD]`, in that order, every other byte left exactly
as it was. Keys and cards are the brief's `replace` passes; emails use a
single-scan equivalent of the brief's pattern (the pattern itself
backtracks at every word character), and the file moves as latin1 bytes
so non-ASCII text round-trips untouched.
