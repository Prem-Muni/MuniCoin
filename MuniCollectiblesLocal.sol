// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;
import "@openzeppelin/contracts@5.4.0/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts@5.4.0/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts@5.4.0/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts@5.4.0/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts@5.4.0/utils/Base64.sol";
import "@openzeppelin/contracts@5.4.0/utils/Strings.sol";

/// @notice LOCAL TEST ONLY. Never deploy to any public network.
/// @dev Remix VM can return chain ID 1 from CHAINID even though RPC reports 1337.
/// This test variant cannot distinguish that VM from mainnet by chain ID.
contract MuniCollectiblesLocal is ERC721, ReentrancyGuard {
    using SafeERC20 for IERC20;
    using Strings for uint256;
    IERC20 public immutable MUNI;
    address public immutable treasury;
    address public constant SEPOLIA_MUNI = 0x675b48375e4553BBe26EcF19549dE064697228f6;
    uint256 public constant GENESIS_ID = 0;
    uint256 public constant GENESIS_DISPLAY_PRICE = 1_000_000 * 1e18;
    uint8 public constant GENESIS_EDITION = 3;
    uint256 public constant MAX_COLLECTION = 376;
    uint256 public totalMinted; // paid editions only
    uint256[3] public minted;
    mapping(uint256 => uint8) public editionOf;
    mapping(uint256 => uint256) public serialOf;
    event Purchased(address indexed buyer, uint256 indexed tokenId, uint8 indexed edition, uint256 paid);

    constructor(address muni, address treasury_) ERC721("Muni Arcade Collectibles LOCAL TEST ONLY", "MUNIFT-TEST") {
        require(block.chainid == 1 || block.chainid == 1337 || block.chainid == 31337, "Local test variant only");
        require(muni != SEPOLIA_MUNI, "Use simulated MUNI only");
        require(muni.code.length > 0 && treasury_ != address(0) && treasury_ != address(this) && treasury_ != muni, "Invalid setup");
        MUNI = IERC20(muni);
        treasury = treasury_;
        editionOf[GENESIS_ID] = GENESIS_EDITION;
        serialOf[GENESIS_ID] = 1;
        _mint(address(this), GENESIS_ID);
    }

    function totalCollectionMinted() external view returns (uint256) {
        return totalMinted + 1;
    }

    /// @dev Genesis is minted once into this contract and can never move or burn.
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        if (tokenId == GENESIS_ID) {
            require(_ownerOf(tokenId) == address(0) && to == address(this), "Genesis permanently reserved");
        }
        return super._update(to, tokenId, auth);
    }

    function price(uint8 edition) public pure returns (uint256) {
        require(edition < GENESIS_EDITION, "Edition not purchasable");
        // Return compile-time base-unit constants to avoid narrow integer arithmetic.
        if (edition == 0) return 25 ether;
        if (edition == 1) return 75 ether;
        return 150 ether;
    }

    function cap(uint8 edition) public pure returns (uint256) {
        require(edition <= GENESIS_EDITION, "Invalid edition");
        return edition == 0 ? 250 : edition == 1 ? 100 : edition == 2 ? 25 : 1;
    }

    function remaining(uint8 edition) external view returns (uint256) {
        require(edition <= GENESIS_EDITION, "Invalid edition");
        return edition == GENESIS_EDITION ? 0 : cap(edition) - minted[edition];
    }

    function buy(uint8 edition) external nonReentrant returns (uint256 tokenId) {
        require(edition < GENESIS_EDITION, "Edition not purchasable");
        require(msg.sender != treasury, "Treasury cannot purchase");
        uint256 cost = price(edition);
        require(minted[edition] < cap(edition), "Sold out");
        uint256 serial = ++minted[edition];
        tokenId = ++totalMinted;
        editionOf[tokenId] = edition;
        serialOf[tokenId] = serial;
        MUNI.safeTransferFrom(msg.sender, treasury, cost);
        _safeMint(msg.sender, tokenId);
        emit Purchased(msg.sender, tokenId, edition, cost);
    }

    function editionName(uint8 edition) public pure returns (string memory) {
        require(edition <= GENESIS_EDITION, "Invalid edition");
        return edition == 0 ? "Pixel Pass" : edition == 1 ? "Neon Drift" : edition == 2 ? "Golden Dragon" : "Muni Genesis";
    }

    function rarity(uint8 edition) public pure returns (string memory) {
        require(edition <= GENESIS_EDITION, "Invalid edition");
        return edition == 0 ? "Common" : edition == 1 ? "Rare" : edition == 2 ? "Legendary" : "Mythic";
    }

    /// @notice Immutable revision-pinned HTTPS links. Availability depends on external hosting.
    function artworkURI(uint8 edition) public pure returns (string memory) {
        require(edition <= GENESIS_EDITION, "Invalid edition");
        string memory file = edition == 0 ? "pixel-pass.webp" : edition == 1 ? "neon-drift.webp" : edition == 2 ? "golden-dragon.webp" : "genesis-grand-prize.webp";
        return string.concat("https://raw.githubusercontent.com/Prem-Muni/MuniCoin/c15469bf03e316bd1b6847c0aa78d7a882409dc9/arcade-art/", file);
    }

    /// @notice SHA-256 of the exact approved WebP bytes, for independent integrity checks.
    function artworkSha256(uint8 edition) public pure returns (bytes32) {
        require(edition <= GENESIS_EDITION, "Invalid edition");
        if (edition == 0) return 0x17dfb91648dcd9cb7df3b3ef5dac6ae324db11f0b5f5ca535aca1672cb7da102;
        if (edition == 1) return 0x7d1a0810ce64b56dc12ee1d2306b2186059ad283d4a29431bf1be54e727e0f71;
        if (edition == 2) return 0xdb20e5f6f468ed8a2c42085fb5dcde92ccf10bc26db7a9bba6fd699b25017a4e;
        return 0x60a43327ed61a35d1f425527867041422e0d99eea25155185b60d0e45591aac9;
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        uint8 e = editionOf[tokenId];
        string memory serial = serialOf[tokenId].toString();
        string memory title = tokenId == GENESIS_ID ? "Muni Genesis #000" : string.concat(editionName(e), " #", serial);
        string memory desc = tokenId == GENESIS_ID
            ? "One-of-one founding mascot. Permanently reserved, not for sale or redeemable. Symbolic display price: 1000000 MUNI."
            : "Muni Arcade numbered testnet collectible. No intended monetary value.";
        string memory jsonHead = string.concat('{"name":"', title, '","description":"', desc, '","image":"', artworkURI(e), '"');
        string memory integrity = string.concat(',"image_sha256":"', Strings.toHexString(uint256(artworkSha256(e)), 32), '"');
        string memory traits = string.concat(',"attributes":[{"trait_type":"Edition","value":"', editionName(e), '"},{"trait_type":"Rarity","value":"', rarity(e), '"},{"trait_type":"Serial","value":', serial, '},{"trait_type":"Edition size","value":', cap(e).toString(), '}');
        if (tokenId == GENESIS_ID) {
            traits = string.concat(traits, ',{"trait_type":"Status","value":"Permanently reserved"},{"trait_type":"Symbolic display price MUNI","value":1000000}');
        }
        return string.concat("data:application/json;base64,", Base64.encode(bytes(string.concat(jsonHead, integrity, traits, "]}"))));
    }
}
