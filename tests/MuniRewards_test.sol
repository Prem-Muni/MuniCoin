// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;
import "remix_tests.sol";
import "../contracts/MuniCoin.sol";
import "../contracts/MuniRewardCore.sol";

// TEST ONLY. Never deploy the harness through a browser wallet or public network.
contract RewardTestHarness is MuniRewardCore {
    constructor(address token, address admin) MuniRewardCore(token, admin) {
        require(block.chainid == 1 || block.chainid == 1337 || block.chainid == 31337, "Local tests only");
    }
}
contract RewardTestOutsider {
    function attempt(MuniRewardCore r, bytes32 id, address who) external {
        r.payReward(id, who, 0, 1 ether);
    }
}

contract MuniRewardsTest {
    MuniCoin token;
    RewardTestHarness rewards;
    address constant PLAYER = address(0xCAFE);

    function beforeEach() public {
        token = new MuniCoin();
        rewards = new RewardTestHarness(address(token), address(this));
    }
    function fundAndStart() internal {
        token.transfer(address(rewards), 100 ether);
        rewards.setPaused(false);
    }
    function expectRevert(bytes memory input, string memory reason) internal {
        (bool ok, bytes memory data) = address(rewards).call(input);
        Assert.ok(!ok, "Expected revert");
        Assert.ok(keccak256(data) == keccak256(abi.encodeWithSignature("Error(string)",reason)), "Expected exact revert reason");
    }
    function checkInitialAndFunding() public {
        Assert.ok(rewards.paused(), "Starts paused");
        Assert.equal(rewards.remainingBudget(), 100 ether, "Lifetime cap");
        expectRevert(abi.encodeCall(rewards.setPaused,(false)), "Budget not funded");
        token.transfer(address(rewards), 99 ether);
        expectRevert(abi.encodeCall(rewards.setPaused,(false)), "Budget not funded");
        token.transfer(address(rewards), 1 ether);
        rewards.setPaused(false);
        Assert.ok(!rewards.paused(), "Fully funded");
    }
    function checkPayoutAndReplay() public {
        fundAndStart();
        bytes32 id = bytes32(uint256(1));
        rewards.payReward(id, PLAYER, 0, 2 ether);
        Assert.equal(token.balanceOf(PLAYER), 2 ether, "Exact reward");
        Assert.equal(rewards.totalPaid(), 2 ether, "Paid ledger");
        Assert.equal(rewards.remainingBudget(), 98 ether, "Budget decreases");
        Assert.equal(rewards.remainingToday(PLAYER), 8 ether, "Daily remainder");
        Assert.equal(token.totalSupply(), 1_000_000 ether, "No mint");
        Assert.ok(rewards.usedClaim(id), "Claim used");
        expectRevert(abi.encodeCall(rewards.payReward,(id,address(0xD00D),uint8(1),1 ether)), "Invalid or used claim");
        Assert.equal(rewards.totalPaid(), 2 ether, "No partial payout");
    }
    function checkDailyCap() public {
        fundAndStart();
        rewards.payReward(bytes32(uint256(1)), PLAYER, 0, 2 ether);
        rewards.payReward(bytes32(uint256(2)), PLAYER, 1, 2 ether);
        rewards.payReward(bytes32(uint256(3)), PLAYER, 2, 3 ether);
        rewards.payReward(bytes32(uint256(4)), PLAYER, 3, 3 ether);
        expectRevert(abi.encodeCall(rewards.payReward,(bytes32(uint256(5)),PLAYER,uint8(0),1 ether)), "Daily limit exceeded");
        Assert.equal(rewards.remainingToday(PLAYER), 0, "Daily limit reached");
        Assert.ok(!rewards.usedClaim(bytes32(uint256(5))), "Rejected claim not consumed");
        rewards.payReward(bytes32(uint256(6)), address(0xD00D), 0, 1 ether);
        Assert.equal(rewards.totalPaid(), 11 ether, "Independent wallet cap");
    }
    function checkInvalidRewards() public {
        fundAndStart();
        bytes32 id = bytes32(uint256(1));
        expectRevert(abi.encodeCall(rewards.payReward,(bytes32(0),PLAYER,uint8(0),1 ether)), "Invalid or used claim");
        expectRevert(abi.encodeCall(rewards.payReward,(id,PLAYER,uint8(0),3 ether)), "Invalid reward");
        expectRevert(abi.encodeCall(rewards.payReward,(id,PLAYER,uint8(2),4 ether)), "Invalid reward");
        expectRevert(abi.encodeCall(rewards.payReward,(id,PLAYER,uint8(0),1.5 ether)), "Invalid reward");
        expectRevert(abi.encodeCall(rewards.payReward,(id,PLAYER,uint8(4),1 ether)), "Invalid game");
        expectRevert(abi.encodeCall(rewards.payReward,(id,address(0),uint8(0),1 ether)), "Invalid recipient");
        expectRevert(abi.encodeCall(rewards.payReward,(id,address(this),uint8(0),1 ether)), "Invalid recipient");
        Assert.equal(rewards.totalPaid(), 0, "No payout");
    }
    function checkAuthorizationAndPause() public {
        fundAndStart();
        RewardTestOutsider outsider = new RewardTestOutsider();
        try outsider.attempt(rewards,bytes32(uint256(1)),PLAYER) {
            Assert.ok(false,"Unauthorized payout must fail");
        } catch Error(string memory reason) {
            Assert.equal(reason,"Treasury only","Caller rejected");
        }
        rewards.setPaused(true);
        expectRevert(abi.encodeCall(rewards.payReward,(bytes32(uint256(1)),PLAYER,uint8(0),1 ether)), "Distribution inactive");
        rewards.setPaused(false);
        rewards.payReward(bytes32(uint256(1)),PLAYER,0,1 ether);
        Assert.equal(rewards.totalPaid(),1 ether,"Resumed");
    }
    function checkLifetimeBudget() public {
        fundAndStart();
        // Extra deposits must not increase payout authority.
        token.transfer(address(rewards), 10 ether);
        for(uint256 i=0;i<33;i++) rewards.payReward(bytes32(i+1),address(uint160(1000+i)),2,3 ether);
        rewards.payReward(bytes32(uint256(34)),PLAYER,0,1 ether);
        expectRevert(abi.encodeCall(rewards.payReward,(bytes32(uint256(35)),PLAYER,uint8(0),1 ether)), "Budget exceeded");
        Assert.equal(rewards.totalPaid(),100 ether,"Hard lifetime cap");
        Assert.equal(token.balanceOf(address(rewards)),10 ether,"Extra funds not spent");
    }
    function checkCloseAndReturn() public {
        fundAndStart();
        expectRevert(abi.encodeCall(rewards.returnFunds,()),"Close first");
        rewards.payReward(bytes32(uint256(1)),PLAYER,0,2 ether);
        rewards.close();
        expectRevert(abi.encodeCall(rewards.setPaused,(false)),"Distribution closed");
        expectRevert(abi.encodeCall(rewards.payReward,(bytes32(uint256(2)),PLAYER,uint8(0),1 ether)),"Distribution inactive");
        rewards.returnFunds();
        Assert.equal(token.balanceOf(address(rewards)),0,"Unused funds returned");
        Assert.equal(token.balanceOf(address(this)),999998 ether,"Treasury receives remainder");
        token.transfer(address(rewards),1 ether);
        rewards.returnFunds();
        Assert.equal(token.balanceOf(address(rewards)),0,"Late deposit recoverable");
    }
}
