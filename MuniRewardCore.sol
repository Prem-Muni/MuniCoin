// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import "@openzeppelin/contracts@5.4.0/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts@5.4.0/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts@5.4.0/utils/ReentrancyGuard.sol";

/// @notice Manually reviewed, fixed-budget testnet rewards. Not a gameplay verifier.
/// @dev Abstract core so local tests can exercise the same implementation.
abstract contract MuniRewardCore is ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable MUNI;
    address public immutable treasury;
    uint256 public constant BUDGET = 100 ether;
    uint256 public constant DAILY_LIMIT = 10 ether;
    uint256 public totalPaid;
    bool public paused = true;
    bool public closed;
    mapping(bytes32 => bool) public usedClaim;
    mapping(address => mapping(uint256 => uint256)) public paidByDay;

    event RewardPaid(bytes32 indexed claimId, address indexed recipient, uint8 indexed game, uint256 amount, uint256 utcDay);
    event PauseChanged(bool paused);
    event DistributionClosed();
    event FundsReturned(uint256 amount);

    modifier onlyTreasury() {
        require(msg.sender == treasury, "Treasury only");
        _;
    }

    constructor(address token, address treasury_) {
        require(token.code.length > 0 && treasury_ != address(0) && treasury_ != address(this) && treasury_ != token, "Invalid setup");
        MUNI = IERC20(token);
        treasury = treasury_;
    }

    function remainingBudget() public view returns (uint256) {
        return BUDGET - totalPaid;
    }

    function utcDay() public view returns (uint256) {
        return block.timestamp / 1 days;
    }

    function remainingToday(address recipient) external view returns (uint256) {
        return DAILY_LIMIT - paidByDay[recipient][utcDay()];
    }

    function gameLimit(uint8 game) public pure returns (uint256) {
        require(game < 4, "Invalid game");
        return game < 2 ? 2 ether : 3 ether;
    }

    /// @notice Fund by ordinary ERC20 transfer; the contract never pulls an allowance.
    /// @dev Activation requires full funding of the remaining lifetime budget.
    function setPaused(bool value) external onlyTreasury {
        require(!closed, "Distribution closed");
        if (!value) require(MUNI.balanceOf(address(this)) >= remainingBudget(), "Budget not funded");
        paused = value;
        emit PauseChanged(value);
    }

    /// @notice Treasury reviews eligibility outside the chain; browser scores are not proof.
    /// @param claimId Globally unique nonzero opaque session identifier, not personal data.
    /// @param amount ERC20 base units; only whole MUNI rewards accepted.
    function payReward(bytes32 claimId, address recipient, uint8 game, uint256 amount)
        external onlyTreasury nonReentrant
    {
        require(!closed && !paused, "Distribution inactive");
        require(claimId != bytes32(0) && !usedClaim[claimId], "Invalid or used claim");
        require(recipient != address(0) && recipient != treasury && recipient != address(this) && recipient != address(MUNI), "Invalid recipient");
        require(amount >= 1 ether && amount % 1 ether == 0 && amount <= gameLimit(game), "Invalid reward");
        require(amount <= remainingBudget(), "Budget exceeded");
        uint256 day = utcDay();
        require(paidByDay[recipient][day] + amount <= DAILY_LIMIT, "Daily limit exceeded");

        usedClaim[claimId] = true;
        paidByDay[recipient][day] += amount;
        totalPaid += amount;
        MUNI.safeTransfer(recipient, amount);
        emit RewardPaid(claimId, recipient, game, amount, day);
    }

    /// @notice Permanently disables payouts. A closed distributor cannot be reopened.
    function close() external onlyTreasury {
        require(!closed, "Distribution closed");
        closed = true;
        paused = true;
        emit PauseChanged(true);
        emit DistributionClosed();
    }

    /// @notice Return all remaining MUNI, including later mistaken deposits, to treasury only.
    function returnFunds() external onlyTreasury nonReentrant {
        require(closed, "Close first");
        uint256 amount = MUNI.balanceOf(address(this));
        if (amount != 0) MUNI.safeTransfer(treasury, amount);
        emit FundsReturned(amount);
    }
}
