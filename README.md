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

## V1.1 polish
- Authorized sender address and account permission chooser, six-decimal ETH display, wrong-network status, local address-only QR (no external QR provider).
- A submitted or uncertain transfer locks new sends in the browser; stored hash survives reload. Check receipt or, only when no hash was returned, manually resolve after checking wallet activity. This is not a cross-device or atomic multi-tab guarantee.
- Transfer form resets only after a confirmed success. Top 10 indexed holders and share of supply; unlisted remainder calculated only from available supply. Wallet activity filters the latest indexed page, not lifetime history. Mint split is displayed only if the full indexed page reconciles to the counter.
- Failed data reads retain last successful values marked stale, or display unavailable. Supply fallback uses the wallet provider on Sepolia or indexed metadata. Holder/history data remain dependent on Blockscout.
- No contract, mascot, hosting or token supply changes. Live tests of V1.1 are still required.


## V1.2 — Muni Arcade
Free Coin Catch browser game and proposed NFT shop preview at `arcade.html`. Scores are local practice points, not MUNI. See `ARCADE.md` for the proposed ERC-721 contract and local test plan. No reward treasury funded, NFT contract deployed, or purchase enabled in this release.

### Reserved Genesis mascot
Muni Genesis #0 is a one-of-one honorary NFT with a symbolic display price of 1,000,000 MUNI. It is not for sale or winnable. The draft contract embeds the original mascot bytes and mints it to itself with a permanent transfer lock. No changes to the deployed MUNI token. See ARCADE.md for validation steps; contract compilation and deployment remain pending.


## V1.3 — Four-page navigation
- Home (index.html): purpose, about and Play / Earn / Collect overview.
- Arcade (arcade.html): existing original artwork, NFT previews and Coin Catch game.
- Token (token.html): existing live on-chain dashboard, wallet, ownership, transfers and tokenomics. app.js remains unchanged and loads only on Token. Legacy homepage fragment links redirect to their new destinations.
- Roadmap (roadmap.html): completed milestones, in-progress collectible contract and future rewards / independent blockchain exploration.
All pages share the same sticky navigation and selected-tab state on desktop and mobile. No new blockchain writes, contracts or dependencies. Game rewards and NFT purchases are not yet enabled.

## V1.4 — MUNIVerse and Prizes
Five shared navigation destinations: Home, Arcade, Prizes, Token and Roadmap. Home crops the text-bearing top and bottom strips of the existing original banner and uses live HTML lettering, keeping the source file unchanged. Arcade retains its original header and Coin Catch, with a future-games section. Prizes uses the existing arcade banner with a live title overlay and the moved NFT collection; old arcade.html#shop links redirect to prizes.html#shop. Claim controls remain disabled pending contract deployment. No cryptocurrency or collectible smart contract changes.


## V1.5 — Arcade expansion
Four free browser games with a shared game picker, independent local personal records and desktop/mobile controls. Coin Catch keeps its existing code and storage key. Memory Match scores completed rounds, Snake scores collected coins, Neon Reflex records the best five-round average. Switching games or hiding the page ends active rounds; no rewards, wallet approvals or external dependencies are introduced. NFT claims remain disabled.


## NFT contract candidate — final artwork
The updated MuniCollectibles contract uses final edition names and immutable revision-pinned image URLs with SHA-256 fingerprints. See NFT_DEPLOYMENT.md and NFT_ARTWORK.json. A Remix test suite is provided but compilation and execution are pending. Claims remain disabled; no token balances or deployed contracts changed.
