// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;
import "./MuniRewardCore.sol";

/// @notice Phase-one Sepolia-only distributor. Starts paused. No mint or upgrade.
contract MuniRewards is MuniRewardCore {
    address public constant SEPOLIA_MUNI = 0x675b48375e4553BBe26EcF19549dE064697228f6;
    address public constant SEPOLIA_TREASURY = 0x6dc87A7E974687997A5AF8B81a08a0ebcCDB6B1b;

    constructor() MuniRewardCore(SEPOLIA_MUNI, SEPOLIA_TREASURY) {
        require(block.chainid == 11155111, "Sepolia only");
    }
}
