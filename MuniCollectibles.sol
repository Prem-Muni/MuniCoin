// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
import "@openzeppelin/contracts@5.4.0/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts@5.4.0/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts@5.4.0/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts@5.4.0/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts@5.4.0/utils/Base64.sol";
import "@openzeppelin/contracts@5.4.0/utils/Strings.sol";

/// @notice Draft Sepolia-only collectible shop. Compile and test in Remix before deployment.
contract MuniCollectibles is ERC721, ReentrancyGuard {
    using SafeERC20 for IERC20;
    using Strings for uint256;
    IERC20 public immutable MUNI;
    address public immutable treasury;
    /// @notice Number of purchasable NFTs minted; excludes reserved Genesis #0.
    uint256 public totalMinted;
    uint256 public constant GENESIS_ID = 0;
    uint256 public constant GENESIS_DISPLAY_PRICE = 1_000_000 * 1e18;
    uint8 public constant GENESIS_EDITION = 3;
    uint256[3] public minted;
    mapping(uint256 => uint8) public editionOf;
    mapping(uint256 => uint256) public serialOf;
    event Purchased(address indexed buyer, uint256 indexed tokenId, uint8 indexed edition, uint256 paid);
    constructor(address muni, address treasury_) ERC721("Muni Arcade Collectibles", "MUNIFT") {
        require(block.chainid == 11155111 || block.chainid == 1337 || block.chainid == 31337, "Test networks only");
        require(muni.code.length > 0 && treasury_ != address(0) && treasury_ != address(this), "Invalid setup");
        MUNI = IERC20(muni);
        treasury = treasury_;
        // Genesis belongs to the contract itself, not a player or administrator.
        editionOf[GENESIS_ID] = GENESIS_EDITION;
        serialOf[GENESIS_ID] = 1;
        _mint(address(this), GENESIS_ID);
    }
    /// @notice Includes the single reserved Genesis NFT.
    function totalCollectionMinted() external view returns (uint256) {
        return totalMinted + 1;
    }
    /// @dev Genesis may only be minted once; no transfers or burns, even by an approved operator.
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        if (tokenId == GENESIS_ID) {
            require(_ownerOf(tokenId) == address(0) && to == address(this), "Genesis permanently reserved");
        }
        return super._update(to, tokenId, auth);
    }
    function price(uint8 edition) public pure returns (uint256) {
        require(edition < 3, "Invalid edition");
        return (edition == 0 ? 25 : edition == 1 ? 75 : 150) * 1e18;
    }
    function cap(uint8 edition) public pure returns (uint256) {
        require(edition < 3, "Invalid edition");
        return edition == 0 ? 250 : edition == 1 ? 100 : 25;
    }
    function buy(uint8 edition) external nonReentrant returns (uint256 tokenId) {
        require(edition < GENESIS_EDITION, "Edition not purchasable");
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
        require(edition < 3, "Invalid edition");
        return edition == 0 ? "Pixel Pass" : edition == 1 ? "Neon Orbit" : "Golden Joystick";
    }
    function artwork(uint8 edition) public pure returns (string memory) {
        require(edition < 3, "Invalid edition");
        if (edition == 0) return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="12" fill="#38213b"/><rect x="8" y="8" width="104" height="104" rx="8" fill="none" stroke="#f7a6c0" stroke-opacity=".35"/><rect x="29" y="37" width="62" height="46" rx="6" fill="#f7a6c0"/><path d="M38 37v46M82 37v46" stroke="#38213b" stroke-width="3" stroke-dasharray="4 4"/><path d="M60 43l5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1z" fill="#38213b"/></svg>';
        if (edition == 1) return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="12" fill="#173a3a"/><rect x="8" y="8" width="104" height="104" rx="8" fill="none" stroke="#8dddc4" stroke-opacity=".35"/><circle cx="60" cy="60" r="25" fill="#8dddc4"/><ellipse cx="60" cy="60" rx="45" ry="14" transform="rotate(-32 60 60)" fill="none" stroke="#f7cb88" stroke-width="5"/><circle cx="80" cy="29" r="4" fill="#f7cb88"/><circle cx="26" cy="82" r="3" fill="#fff"/></svg>';
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="12" fill="#42311e"/><rect x="8" y="8" width="104" height="104" rx="8" fill="none" stroke="#f7cb88" stroke-opacity=".35"/><rect x="24" y="72" width="72" height="22" rx="5" fill="#f7cb88"/><rect x="52" y="37" width="13" height="39" rx="3" fill="#c69448"/><circle cx="59" cy="34" r="15" fill="#f7cb88"/><circle cx="81" cy="79" r="5" fill="#42311e"/><path d="M30 15v12M24 21h12M94 35v12M88 41h12" stroke="#f7cb88" stroke-width="3"/></svg>';
    }
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        if (tokenId == GENESIS_ID) {
            return string.concat("data:application/json;base64,", Base64.encode(bytes(string.concat(
                '{"name":"Muni Genesis #0","description":"One-of-one founding mascot. Symbolic display price of 1000000 MUNI; permanently reserved, not for sale or redeemable. Experimental testnet collectible.","image":"data:image/webp;base64,',
                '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',
                '","attributes":[{"trait_type":"Edition","value":"Mythic"},{"trait_type":"Status","value":"Permanently reserved"},{"trait_type":"Display price MUNI","value":1000000}]}'
            ))));
        }
        uint8 e = editionOf[tokenId];
        string memory title = string.concat(editionName(e), " #", serialOf[tokenId].toString());
        string memory img = Base64.encode(bytes(artwork(e)));
        return string.concat("data:application/json;base64,", Base64.encode(bytes(string.concat(
            '{"name":"', title, '","description":"Muni Arcade experimental testnet collectible. No intended monetary value.","image":"data:image/svg+xml;base64,', img,
            '","attributes":[{"trait_type":"Edition","value":"', editionName(e), '"},{"trait_type":"Serial","value":', serialOf[tokenId].toString(), '}]}'
        ))));
    }
}
