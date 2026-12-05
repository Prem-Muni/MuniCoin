// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;
// Copy this file into Remix's tests folder; contracts must be in contracts/.
import "remix_tests.sol";
import "../contracts/MuniCoin.sol";
import "../contracts/MuniCollectiblesLocal.sol";
import "@openzeppelin/contracts@5.4.0/token/ERC721/utils/ERC721Holder.sol";

contract MuniCollectiblesLocalTest is ERC721Holder {
    MuniCoin token;
    MuniCollectiblesLocal nft;
    address constant TREASURY = address(0xBEEF);
    address constant RECIPIENT = address(0xCAFE);

    function beforeEach() public {
        token = new MuniCoin();
        nft = new MuniCollectiblesLocal(address(token), TREASURY);
    }

    function checkGenesis() public {
        Assert.equal(nft.ownerOf(0), address(nft), "Genesis owner");
        Assert.equal(nft.totalCollectionMinted(), 1, "One reserved NFT");
        Assert.equal(nft.totalMinted(), 0, "No paid mints yet");
        Assert.equal(nft.remaining(3), 0, "Genesis cannot be claimed");
        Assert.equal(nft.GENESIS_DISPLAY_PRICE(), 1_000_000 ether, "Symbolic display price");
        Assert.equal(nft.editionName(3), "Muni Genesis", "Genesis title");
        Assert.ok(bytes(nft.tokenURI(0)).length > 100, "Metadata exists");
    }

    function checkPricesAndMetadata() public {
        Assert.equal(nft.price(0), 25 ether, "Pixel price");
        Assert.equal(nft.price(1), 75 ether, "Neon price");
        Assert.equal(nft.price(2), 150 ether, "Dragon price");
        Assert.equal(nft.cap(0)+nft.cap(1)+nft.cap(2)+nft.cap(3), 376, "Total cap");
        Assert.equal(nft.editionName(0), "Pixel Pass", "Pixel name");
        Assert.equal(nft.editionName(1), "Neon Drift", "Neon name");
        Assert.equal(nft.editionName(2), "Golden Dragon", "Dragon name");
        Assert.equal(nft.artworkURI(3), "https://raw.githubusercontent.com/Prem-Muni/MuniCoin/c15469bf03e316bd1b6847c0aa78d7a882409dc9/arcade-art/genesis-grand-prize.webp", "Approved art URI");
        Assert.ok(nft.artworkSha256(3) == 0x60a43327ed61a35d1f425527867041422e0d99eea25155185b60d0e45591aac9, "Approved art digest");
    }

    function checkPurchaseAndTransfer() public {
        token.approve(address(nft), 25 ether);
        uint256 id = nft.buy(0);
        Assert.equal(id, 1, "First paid token");
        Assert.equal(nft.ownerOf(id), address(this), "Buyer owns NFT");
        Assert.equal(token.balanceOf(TREASURY), 25 ether, "Treasury receives payment");
        Assert.equal(token.balanceOf(address(this)), 999975 ether, "Buyer pays exact amount");
        Assert.equal(token.allowance(address(this), address(nft)), 0, "Allowance consumed");
        Assert.equal(token.totalSupply(), 1_000_000 ether, "MUNI unchanged");
        Assert.equal(nft.remaining(0), 249, "Edition inventory");
        Assert.equal(nft.serialOf(id), 1, "Edition serial");
        Assert.ok(bytes(nft.tokenURI(id)).length > 100, "Metadata exists");
        nft.transferFrom(address(this), RECIPIENT, id);
        Assert.equal(nft.ownerOf(id), RECIPIENT, "Paid NFT transferable");
    }

    function checkOtherEditions() public {
        token.approve(address(nft), 225 ether);
        uint256 neon = nft.buy(1);
        uint256 dragon = nft.buy(2);
        Assert.equal(uint256(nft.editionOf(neon)), 1, "Neon edition");
        Assert.equal(uint256(nft.editionOf(dragon)), 2, "Dragon edition");
        Assert.equal(token.balanceOf(TREASURY), 225 ether, "Correct total payment");
        Assert.equal(nft.totalCollectionMinted(), 3, "Genesis plus two paid");
        Assert.equal(nft.serialOf(neon), 1, "Neon serial");
        Assert.equal(nft.serialOf(dragon), 1, "Dragon serial");
    }

    function checkNoAllowance() public {
        try nft.buy(0) returns (uint256) {
            Assert.ok(false, "Purchase must revert");
        } catch {
            Assert.equal(nft.totalMinted(), 0, "No partial mint");
            Assert.equal(token.balanceOf(TREASURY), 0, "No partial payment");
        }
    }

    function checkGenesisCannotBeBoughtOrMoved() public {
        token.approve(address(nft), 1_000_000 ether);
        try nft.buy(3) returns (uint256) {
            Assert.ok(false, "Genesis must not be purchasable");
        } catch Error(string memory reason) {
            Assert.equal(reason, "Edition not purchasable", "Correct restriction");
        }
        try nft.transferFrom(address(nft), address(this), 0) {
            Assert.ok(false, "Genesis must not move");
        } catch Error(string memory reason) {
            Assert.equal(reason, "Genesis permanently reserved", "Correct movement restriction");
        }
        try nft.safeTransferFrom(address(nft), address(this), 0) {
            Assert.ok(false, "Safe transfer must also fail");
        } catch Error(string memory reason) {
            Assert.equal(reason, "Genesis permanently reserved", "Correct safe transfer restriction");
        }
        Assert.equal(nft.ownerOf(0), address(nft), "Owner unchanged");
        Assert.equal(token.balanceOf(TREASURY), 0, "No funds spent");
        Assert.equal(nft.totalCollectionMinted(), 1, "No extra mint");
    }

    function checkInvalidEditionAndTreasury() public {
        try nft.buy(255) returns (uint256) {
            Assert.ok(false, "Invalid edition must fail");
        } catch Error(string memory reason) {
            Assert.equal(reason, "Edition not purchasable", "Invalid edition blocked");
        }
        try new MuniCollectiblesLocal(address(token), address(0)) returns (MuniCollectiblesLocal) {
            Assert.ok(false, "Zero treasury must fail");
        } catch Error(string memory reason) {
            Assert.equal(reason, "Invalid setup", "Invalid treasury blocked");
        }
    }

    function checkInsufficientBalance() public {
        token.transfer(RECIPIENT, token.balanceOf(address(this))-1 ether);
        token.approve(address(nft), 25 ether);
        try nft.buy(0) returns (uint256) {
            Assert.ok(false, "Insufficient balance must fail");
        } catch {
            Assert.equal(nft.totalMinted(), 0, "No partial mint");
            Assert.equal(token.balanceOf(TREASURY), 0, "No partial payment");
        }
    }

    function checkSoldOutDragon() public {
        token.approve(address(nft), 26*150 ether);
        for (uint256 i=0; i<25; i++) nft.buy(2);
        Assert.equal(nft.remaining(2), 0, "Dragon sold out");
        Assert.equal(nft.serialOf(25), 25, "Last serial");
        try nft.buy(2) returns (uint256) {
            Assert.ok(false, "26th dragon must fail");
        } catch Error(string memory reason) {
            Assert.equal(reason, "Sold out", "Cap enforced");
        }
        Assert.equal(nft.totalMinted(), 25, "No extra mint");
        Assert.equal(token.balanceOf(TREASURY), 3750 ether, "Correct payment");
        Assert.equal(token.allowance(address(this), address(nft)), 150 ether, "Failed mint does not consume allowance");
    }
}
