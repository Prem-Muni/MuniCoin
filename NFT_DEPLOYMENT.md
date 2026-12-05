# NFT deployment candidate — STOP before public deployment
## Approved editions
Pixel Pass (0): 25 MUNI, 250 editions.
Neon Drift (1): 75 MUNI, 100 editions.
Golden Dragon (2): 150 MUNI, 25 editions.
Muni Genesis (3, token ID 0): 1 of 1, symbolic display price 1,000,000 MUNI, never purchasable or transferable. Total cap 376; 375 paid mints.

## Artwork
The metadata JSON is generated on-chain. Images are exact approved WebP files referenced via revision-pinned HTTPS links, with SHA-256 fingerprints hardcoded on-chain. See NFT_ARTWORK.json. This avoids embedding hundreds of kilobytes in contract bytecode. GitHub availability is not guaranteed; these are not fully on-chain images. Before deploying, accept this tradeoff or choose a permanent storage design instead. Do not change the approved artwork files. The original ERC-20 MUNI token is unchanged.

## Remix local testing (no real ETH)
1. Open app.remix.live in the existing Chrome profile. Create or replace contracts/MuniCollectibles.sol from the repository root MuniCollectibles.sol. Keep contracts/MuniCoin.sol unchanged.
2. Select compiler 0.8.34, EVM version Shanghai, optimizer enabled, 200 runs. Compile MuniCollectibles.sol. Inspect errors, warnings and deployed bytecode size. Do not connect a live network yet.
3. Select Remix VM (local). Deploy MuniCoin first from a local test account. Copy its address; this is NOT the Sepolia address. Deploy MuniCollectibles with that local token address and a DIFFERENT local account as treasury. The contract restricts chain IDs to Sepolia (11155111) and local IDs 1337/31337. On Sepolia it additionally checks the exact original MUNI address.
4. Check ownerOf(0) equals the collectible contract address. totalCollectionMinted() = 1; totalMinted() = 0. remaining(3) = 0. buy(3) must revert even with full allowance.
5. From the local MUNI holder, approve the collectible contract for exactly 25000000000000000000 base units (25 MUNI). Call buy(0). Check NFT #1 owner, serial, inventory, treasury credit, buyer debit, allowance zero, unchanged MUNI supply.
6. Test the other editions, invalid input, no allowance, insufficient balance, sold-out caps, Genesis transfer rejection and normal NFT transfers. Use the optional Solidity Unit Testing plugin with tests/MuniCollectibles_test.sol; copy that file into Remix tests/ (and contract files into contracts/). The test suite has been prepared, NOT compiled or executed in this environment. If sold-out test exceeds the test gas limit, run as separate transactions. Additional reentrancy and malicious receiver tests are required before public use.
7. Check tokenURI(0) and tokenURI(1) by decoding their Base64 JSON. Verify the correct original image renders and its SHA-256 matches NFT_ARTWORK.json. Confirm runtime bytecode fits the EVM limit. Test wallet NFT display; some wallets may not render external WebP images or data URI metadata.
8. Only after passing tests and agreeing to image hosting and treasury choices, select Sepolia in MetaMask. Use original MUNI contract 0x675b48375e4553BBe26EcF19549dE064697228f6 and an explicitly chosen separate treasury. Verify deployment source and settings, including immutable addresses. Never use real ETH. No actual deployment is included in this preparation.
9. Frontend claims remain disabled until the deployed address, chain ID, source, token and treasury are checked. Approve exact cost, confirm purchase separately, verify receipt, provide unused allowance revocation. No unlimited approvals. Build owned-NFT gallery and verified rewards afterward.

## Deliberate design choices
Treasury is immutable, receives payment directly, and cannot buy from itself (would otherwise bypass economic cost). No owner/admin mint, no price changes, no upgrade, no new MUNI supply, no gameplay reward mechanism. All purchase methods are testnet-only by design. This is a candidate, not an audited contract.
