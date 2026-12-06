# Arcade rewards — preview and activation gates

Approved maximum per completed game: Coin Catch 2, Memory Match 2, Muni Snake 3, Neon Reflex 3 MUNI; future daily wallet maximum 10 MUNI. The website implements only a browser-local simulation with 10 preview units per UTC day, not wallet enforcement or a token entitlement. The preview does not connect a wallet, send transactions, or call a reward contract. Scores, local storage, and custom events are user-controlled; never trust them for payouts.

## Preview tier choices
- Coin Catch: full 30-second round, 100/200 points for 1/2.
- Memory Match: all pairs complete, 100/700 points for 1/2.
- Muni Snake: collision or board clear, 5/10/15 coins for 1/2/3.
- Neon Reflex: five valid reactions, average at most 600/400/300 ms for 1/2/3.
- Highest matching tier only; daily simulated total capped at 10. Abandoned rounds do not qualify. Browser data can be altered or cleared and is not synchronized across devices.

## Before actual payouts
Require independent server-side session issuance and replay validation with game-specific input/time limits; enforce one-time sessions, authenticated recipient wallets, rate limits, per-wallet UTC daily cap and a separately approved global treasury budget. A wallet cap alone cannot prevent multiple-wallet abuse. No private keys in GitHub Pages, code, or local storage. Start with owner-reviewed manual payouts or a separately reviewed bounded reward distributor, funded only with existing testnet MUNI. No automated payout, wallet signing, treasury funding or additional token minting is enabled in this change. Resolve the malicious-site classification and complete security review before encouraging further transactions.

## Approved phase-one budget and treasury dashboard
The initial planned reward budget is 100 MUNI, with a future maximum of 10 MUNI per wallet per UTC day. The read-only Token / Treasury section shows the designated treasury wallet's on-chain MUNI balance and gross lifetime NFT proceeds calculated from fixed-price paid mint counters. Balance coverage is not a reserved budget. No funds have been allocated or transferred, no reward expense ledger exists yet, and payouts remain disabled. Paid services and entry fees are deferred; no new paid infrastructure is required. Future spending controls and expenses must be tied to a verified payout ledger and independently enforced limits.
