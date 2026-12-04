# MuniCoin — Sepolia testnet website

Static, no-build website for MuniCoin (MUNI), contract `0x675b48375e4553BBe26EcF19549dE064697228f6`, chain ID 11155111. No real-money trading, token sale, API keys or private keys. The mascot is provisional; verify usage rights before a commercial launch.

## Publish
This repository contains the website at its root. Enable GitHub Pages with Settings → Pages → Deploy from a branch → main → / (root) → Save. GitHub Pages should publish the site at the project URL displayed in Settings. Open using the Chrome profile with MetaMask. Do not upload wallet credentials.

## Validation checklist
- Read-only statistics: total supply 1,000,000 MUNI; explorer counts and transfer events should reflect actual chain data. No values are fabricated when endpoints fail. The initial mint is a transfer event.
- Connect MetaMask, verify Sepolia, and compare your MUNI and ETH balances with the wallet. Switch accounts and confirm the balance updates.
- Try switching to Ethereum mainnet: send and import must be disabled until Sepolia is selected.
- Use Add MUNI to MetaMask to request token import. Wallet support for the optional image may vary.
- Test an invalid address and an excessive amount: no transaction should be requested.
- Test a small fractional MUNI transfer only after reviewing the contract, recipient, amount and Sepolia network in MetaMask. Do not send again if status is uncertain; check wallet activity and explorer.

## Data and limitations
PublicNode and rpc.sepolia.org provide read-only RPC fallback; Blockscout provides indexed holder counts, transfers and backup supply. Counts/history may lag or be unavailable. MetaMask handles all signing. The app never requests seed phrases, private keys or token allowances. The supplied Solidity source reproduces the contract written during the tutorial; it is not an independent bytecode audit. Live endpoints and actual MetaMask interactions require testing after hosting; this is an educational prototype, not production audited software.