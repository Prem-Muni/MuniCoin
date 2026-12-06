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

## Phase-one distributor candidate (not deployed)
- Source: MuniRewardCore.sol and MuniRewards.sol. The release is Sepolia-only, with immutable existing MUNI and treasury addresses; the treasury is the sole operator.
- Hard lifetime cap of 100 MUNI (additional deposits do not increase it). Starts paused; activation requires the remaining budget fully funded. Only 1/2 whole MUNI for Coin Catch and Memory Match and 1/2/3 for Snake and Reflex; daily maximum 10 per recipient at UTC payout day (block timestamp), not gameplay day. Duplicate nonzero claim IDs rejected globally. Manual eligibility review is required; unique IDs do not prove gameplay or prevent operator mistakes using new IDs. No player-initiated or automated claims.
- Treasury can pause, resume, irreversibly close, and return unused MUNI to itself only after closing. No mint, upgrade, allowance pulls, entry fees or fee collection. No key storage or website payout integration. RewardPaid events and totalPaid form a future on-chain expense ledger once deployed.
- Test suite: tests/MuniRewards_test.sol. Copy MuniCoin.sol and MuniRewardCore.sol to Remix contracts/, test file to tests/. Solidity 0.8.34, Shanghai, optimizer 200; run Solidity unit testing in local VM only. The test harness tolerates the Remix simulated chain ID 1 and must never be deployed on any public network. The suite covers funding, replay, payout rules, pause, unauthorized caller, lifetime budget and closure. UTC rollover requires a time-travel-enabled test runner; not covered here. No compiler or EVM execution results are claimed.
- Before release: compile both source files, run and review tests (including UTC rollover and independent security review), verify actual treasury ownership and Sepolia token configuration, resolve the malicious-site warning, then separately authorize deployment and funding. Do not transfer funds now. Existing token and NFT contracts are unchanged.

## Reported Sepolia deployment and read-only ledger
Owner reported successful deployment at `0x4423a6d787a8CC4296da7dfF24B765ab95E8282E` and seven local functional tests passing. No independent bytecode/source verification or UTC rollover test is claimed. Token / Treasury now checks live configuration, paid totals, remaining budget, actual distributor balance, pause/close status and per-wallet daily amounts through public Sepolia RPC. Recent event history is limited to the last 2,000 blocks and latest 20 events, separate from lifetime totals. No funding or activation requested or performed. Review MetaMask classification and security before payout activation.
