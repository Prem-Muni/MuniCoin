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
    uint256 public totalMinted;
    uint256[3] public minted;
    mapping(uint256 => uint8) public editionOf;
    mapping(uint256 => uint256) public serialOf;
    event Purchased(address indexed buyer, uint256 indexed tokenId, uint8 indexed edition, uint256 paid);
    constructor(address muni, address treasury_) ERC721("Muni Arcade Collectibles", "MUNIFT") {
        require(block.chainid == 11155111 || block.chainid == 1337 || block.chainid == 31337, "Test networks only");
        require(muni.code.length > 0 && treasury_ != address(0) && treasury_ != address(this), "Invalid setup");
        MUNI = IERC20(muni);
        treasury = treasury_;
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
        uint8 e = editionOf[tokenId];
        string memory title = string.concat(editionName(e), " #", serialOf[tokenId].toString());
        string memory img = Base64.encode(bytes(artwork(e)));
        return string.concat("data:application/json;base64,", Base64.encode(bytes(string.concat(
            '{"name":"', title, '","description":"Muni Arcade experimental testnet collectible. No intended monetary value.","image":"data:image/svg+xml;base64,', img,
            '","attributes":[{"trait_type":"Edition","value":"', editionName(e), '"},{"trait_type":"Serial","value":', serialOf[tokenId].toString(), '}]}'
        ))));
    }
}
