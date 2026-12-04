// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
import "@openzeppelin/contracts@5.4.0/token/ERC20/ERC20.sol";
contract MuniCoin is ERC20 {
    uint256 public constant MAX_SUPPLY = 1_000_000 * 10**18;
    constructor() ERC20("MuniCoin", "MUNI") {
        _mint(msg.sender, MAX_SUPPLY);
    }
}
