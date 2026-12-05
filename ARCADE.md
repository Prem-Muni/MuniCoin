# Current NFT contract and test plan

See [NFT_DEPLOYMENT.md](NFT_DEPLOYMENT.md) for the current candidate and steps. The historical notes below describe earlier versions and are superseded where they differ, especially placeholder art, names and fully on-chain image storage.

# Muni Arcade — phase 4 / V1.2
## Live today
Coin Catch is free to play. The score is practice points stored in browser local storage, not a wallet balance or transferable MUNI. No blockchain requests, deposits, gambling, or reward claims are made by the game. The collectible shop is a preview only.

## Proposed fixed-price collectibles
| Edition (ID) | Price in existing MUNI | Maximum NFTs |
|---|---:|---:|
| Pixel Pass (0) | 25 | 250 |
| Neon Orbit (1) | 75 | 100 |
| Golden Joystick (2) | 150 | 25 |
| Muni Genesis (#0; reserved edition 3) | 1,000,000 (symbolic, not for sale) | 1 |

Prices, caps, and artwork are initial design choices and may be revised before deployment. The original ERC-20 token at 0x675b48375e4553BBe26EcF19549dE064697228f6 is unchanged. The separate ERC-721 draft uses on-chain SVG and JSON data URIs, fixed prices/caps, exact payment via SafeERC20, and a reentrancy guard. NFT minting does not mint MUNI. Payments go to an immutable treasury address selected before deployment. No new MUNI is created; no automatic reward claim exists.

## Local Remix tests before Sepolia
1. Copy the existing MuniCoin.sol and MuniCollectibles.sol into Remix. Compile with compatible Solidity and OpenZeppelin 5.4.0; use a local Remix VM with chain ID 1337 or 31337. Do not select mainnet.
2. Deploy the local MUNI and collectible contracts. For the collectible constructor use the local ERC-20 address and a separate local account as treasury. Never use real funds.
3. Confirm price(0) = 25 * 10^18, cap(0) = 250; check the other editions. Attempt buy(0) with no allowance and verify revert.
4. From a funded local buyer approve only 25 * 10^18 MUNI for the collectible contract, then call buy(0). Verify MUNI decreases by 25, treasury increases by 25, total MUNI supply is unchanged, buyer owns NFT #1, serial is 1, allowance is zero, and tokenURI returns encoded JSON/image.
5. Test invalid edition, insufficient balance, exhausted allowance, sold-out edition, NFT transfer and rejection of zero treasury. Reentrancy and contract-receiver cases need additional automated tests.
6. Only after review, deploy on Sepolia with the actual MUNI contract and an explicitly selected treasury. Verify source, share full collectible address, and integrate shop wallet actions only after checking chain ID, contract bytecode and configuration.
7. Frontend purchase flow: read live price/cap/remaining supply; verify exact approval spender and amount; verify receipt; request buy separately; verify NFT ownership and MUNI transfer. Never request unlimited approval. Offer a revoke path for unused approvals.
## Rewards plan
Do not trust client-side score or localStorage as proof of play. Start with manual discretionary test MUNI awards from a separate funded wallet or design a verified capped reward mechanism with replay/abuse protection. No treasury transfer or reward funding is authorized or performed by this release.
## Checks
This release is an educational prototype. Solidity draft is not yet compiled or audited; the live NFT purchase flow is not implemented. On-chain art is original geometric SVG; the existing mascot is provisional branding.

## Reserved mascot: Muni Genesis #0
The original site's mascot.webp is embedded directly in Genesis metadata as a WebP data URI. No external art hosting is required. The displayed 1,000,000 MUNI equals the full fixed token supply but is not a purchase price or a market valuation. The constructor mints #0 to the collectible contract itself. The _update override permanently rejects further movement (including burns), and buy(3) is explicitly rejected even if a player controls the entire MUNI supply. The three purchasable editions and their 375 combined limit are unchanged; maximum collection size is 376 including the honorary mascot. totalMinted counts paid mints; totalCollectionMinted includes Genesis. Before deployment, test ownerOf(0) equals the NFT contract, tokenURI(0) includes the original WebP image, totalCollectionMinted() equals 1 initially, buy(3) reverts regardless of allowance, and transferFrom/safeTransferFrom of token #0 revert. Confirm original paid mint behavior is unaffected. The contract is still an uncompiled draft; the mascot is not yet minted. Verify artwork rights before commercial use.


## V1.2.3 artwork selection (website preview)
Homepage: full-width `arcade-art/muni-universe-banner.webp`, a new rendering of the selected group banner with Pixel Pass, Neon Drift (sunglasses/beanie, no floral clothing), and Golden Dragon. The grand-prize card uses `arcade-art/genesis-grand-prize.webp` from the selected cat-only screenshot; the other three use `pixel-pass.webp`, `neon-drift.webp`, and `golden-dragon.webp` in the same directory. The image files must be uploaded before the layout displays them; no broken-image placeholders or substitutions are used. Existing draft Solidity metadata still references the previous art and names. Do not deploy the draft until its image storage and metadata are updated and tested. The current price/cap and Genesis reservation rules are unchanged.


## V1.2.4 arcade layout
The arcade now uses a full-width cinematic strip (`arcade-art/arcade-banner.webp`) derived from the original generated design, a separate cat-only Genesis showcase, and three responsive neon collectible cards above the existing free-play game. Wallet navigation leads to the existing tested wallet interface. No payment or reward features have been enabled. Artwork assets must be uploaded to arcade-art before showing; the contract still needs final metadata and testing. Homepage retains its separately approved full-width group banner.

## V1.4 — Dedicated prize gallery
The existing NFT collection preview is now at prizes.html#shop. Arcade remains games-only. The Genesis card retains its symbolic 1,000,000 MUNI value and permanent reservation; the Home banner instead displays “1 of 1 NFT”. The approved original image files are unchanged; the website uses a crop and live text for Home and a title overlay for Prizes. No claim, reward or purchase functionality has been enabled. Final NFT metadata and contract tests remain outstanding.
