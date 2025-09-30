import { anyValue } from "@nomicfoundation/hardhat-chai-matchers/withArgs";
import {
  time,
  loadFixture,
} from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { expect } from "chai";
import hre from "hardhat";

describe("CustomERC20", function () {
  async function deployERC20Contract() {
    const [deployer, account1, account2, otherAccount] = await hre.ethers.getSigners();
    const name = "SPARK";
    const symbol = "SPK";
    const decimals = 18n;

    const erc20 = await hre.ethers.getContractFactory("CustomERC20");
    const erc20Contract = await erc20.deploy(name, symbol, decimals, deployer);

    return { 
      erc20Contract, 
      deployer, 
      account1, 
      account2, 
      otherAccount, 
      name, 
      symbol,
      decimals
    };
  }

  describe("Deployment", function() {
    it("should deploy erc20 Contract with appropriate params", async function () {
      const {erc20Contract, name, symbol, decimals} = await loadFixture(deployERC20Contract);

      expect(await erc20Contract.name()).to.be.equal(name);
      expect(await erc20Contract.symbol()).to.be.equal(symbol);
      expect(await erc20Contract.decimals()).to.be.equal(decimals);

      expect(await erc20Contract.totalSupply()).to.be.equal(18000n);
      expect(await erc20Contract.balanceOf(await erc20Contract.getAddress())).to.be.equal(0n);
    });
  });

  describe("Mint Function", function() {
    it("should mint tokens to a valid address", async function () {
      const { erc20Contract, account1 } = await loadFixture(deployERC20Contract);
      const mintAmount = 1000n;

      const initialBalance = await erc20Contract.balanceOf(account1);
      const initialTotalSupply = await erc20Contract.totalSupply();

      await expect(erc20Contract.testMint(account1, mintAmount))
        .to.emit(erc20Contract, 'Transfer')
        .withArgs(hre.ethers.ZeroAddress, account1.address, mintAmount);

      expect(await erc20Contract.balanceOf(account1)).to.equal(initialBalance + mintAmount);
      expect(await erc20Contract.totalSupply()).to.equal(initialTotalSupply + mintAmount);
    });

    it("should mint tokens by deployer", async function () {
      const { erc20Contract, deployer, account1 } = await loadFixture(deployERC20Contract);
      const mintAmount = 500n;

      await expect(erc20Contract.connect(deployer).testMint(account1, mintAmount))
        .not.to.be.reverted;

      expect(await erc20Contract.balanceOf(account1)).to.equal(mintAmount);
    });

    it("should revert when minting to zero address", async function () {
      const { erc20Contract } = await loadFixture(deployERC20Contract);
      const mintAmount = 1000n;

      await expect(erc20Contract.testMint(hre.ethers.ZeroAddress, mintAmount))
        .to.be.revertedWithCustomError(erc20Contract, "ERC20InvalidReceiver")
        .or.to.be.revertedWith("ERC20: mint to the zero address");
    });

    it("should revert when non-deployer tries to mint", async function () {
      const { erc20Contract, account1, account2 } = await loadFixture(deployERC20Contract);
      const mintAmount = 1000n;

      await expect(erc20Contract.connect(account1).testMint(account2, mintAmount))
        .to.be.revertedWithCustomError(erc20Contract, "OwnableUnauthorizedAccount")
        .or.to.be.revertedWith("Ownable: caller is not the owner");
    });

    it("should handle multiple mints correctly", async function () {
      const { erc20Contract, account1 } = await loadFixture(deployERC20Contract);
      const mintAmount1 = 1000n;
      const mintAmount2 = 2000n;

      await erc20Contract.testMint(account1, mintAmount1);
      expect(await erc20Contract.balanceOf(account1)).to.equal(mintAmount1);

      await erc20Contract.testMint(account1, mintAmount2);
      expect(await erc20Contract.balanceOf(account1)).to.equal(mintAmount1 + mintAmount2);
    });
  });

  describe("Burn Function", function() {
    it("should burn tokens from a valid address", async function () {
      const { erc20Contract, account1 } = await loadFixture(deployERC20Contract);
      const mintAmount = 1000n;
      const burnAmount = 500n;

      // First mint some tokens
      await erc20Contract.testMint(account1, mintAmount);
      const initialBalance = await erc20Contract.balanceOf(account1);
      const initialTotalSupply = await erc20Contract.totalSupply();

      // Burn tokens
      await expect(erc20Contract.testBurn(account1, burnAmount))
        .to.emit(erc20Contract, 'Transfer')
        .withArgs(account1.address, hre.ethers.ZeroAddress, burnAmount);

      expect(await erc20Contract.balanceOf(account1)).to.equal(initialBalance - burnAmount);
      expect(await erc20Contract.totalSupply()).to.equal(initialTotalSupply - burnAmount);
    });

    it("should burn tokens by deployer", async function () {
      const { erc20Contract, deployer, account1 } = await loadFixture(deployERC20Contract);
      const mintAmount = 1000n;
      const burnAmount = 500n;

      await erc20Contract.connect(deployer).testMint(account1, mintAmount);
      await expect(erc20Contract.connect(deployer).testBurn(account1, burnAmount))
        .not.to.be.reverted;

      expect(await erc20Contract.balanceOf(account1)).to.equal(mintAmount - burnAmount);
    });

    it("should revert when burning from zero address", async function () {
      const { erc20Contract } = await loadFixture(deployERC20Contract);
      const burnAmount = 1000n;

      await expect(erc20Contract.testBurn(hre.ethers.ZeroAddress, burnAmount))
        .to.be.revertedWithCustomError(erc20Contract, "ERC20InvalidSender")
        .or.to.be.revertedWith("ERC20: burn from the zero address");
    });

    it("should revert when burning more than balance", async function () {
      const { erc20Contract, account1 } = await loadFixture(deployERC20Contract);
      const mintAmount = 1000n;
      const burnAmount = 1500n;

      await erc20Contract.testMint(account1, mintAmount);

      await expect(erc20Contract.testBurn(account1, burnAmount))
        .to.be.revertedWithCustomError(erc20Contract, "ERC20InsufficientBalance")
        .or.to.be.revertedWith("ERC20: burn amount exceeds balance");
    });

    it("should revert when non-deployer tries to burn", async function () {
      const { erc20Contract, account1, account2 } = await loadFixture(deployERC20Contract);
      const mintAmount = 1000n;
      const burnAmount = 500n;

      await erc20Contract.testMint(account1, mintAmount);

      await expect(erc20Contract.connect(account2).testBurn(account1, burnAmount))
        .to.be.revertedWithCustomError(erc20Contract, "OwnableUnauthorizedAccount")
        .or.to.be.revertedWith("Ownable: caller is not the owner");
    });

    it("should handle full balance burn correctly", async function () {
      const { erc20Contract, account1 } = await loadFixture(deployERC20Contract);
      const mintAmount = 1000n;

      await erc20Contract.testMint(account1, mintAmount);
      await erc20Contract.testBurn(account1, mintAmount);

      expect(await erc20Contract.balanceOf(account1)).to.equal(0n);
      expect(await erc20Contract.totalSupply()).to.equal(18000n); // Initial total supply
    });

    it("should handle multiple burns correctly", async function () {
      const { erc20Contract, account1 } = await loadFixture(deployERC20Contract);
      const mintAmount = 1000n;
      const burnAmount1 = 300n;
      const burnAmount2 = 400n;

      await erc20Contract.testMint(account1, mintAmount);
      
      await erc20Contract.testBurn(account1, burnAmount1);
      expect(await erc20Contract.balanceOf(account1)).to.equal(mintAmount - burnAmount1);

      await erc20Contract.testBurn(account1, burnAmount2);
      expect(await erc20Contract.balanceOf(account1)).to.equal(mintAmount - burnAmount1 - burnAmount2);
    });
  });

  describe("Mint and Burn Integration", function() {
    it("should maintain correct total supply after mint and burn operations", async function () {
      const { erc20Contract, account1, account2 } = await loadFixture(deployERC20Contract);
      const initialTotalSupply = await erc20Contract.totalSupply();
      const mintAmount1 = 1000n;
      const mintAmount2 = 2000n;
      const burnAmount1 = 500n;
      const burnAmount2 = 1000n;

      // Mint operations
      await erc20Contract.testMint(account1, mintAmount1);
      await erc20Contract.testMint(account2, mintAmount2);

      // Burn operations
      await erc20Contract.testBurn(account1, burnAmount1);
      await erc20Contract.testBurn(account2, burnAmount2);

      const finalTotalSupply = await erc20Contract.totalSupply();
      const expectedTotalSupply = initialTotalSupply + mintAmount1 + mintAmount2 - burnAmount1 - burnAmount2;

      expect(finalTotalSupply).to.equal(expectedTotalSupply);
    });

    it("should handle complex mint/burn scenarios", async function () {
      const { erc20Contract, account1, account2 } = await loadFixture(deployERC20Contract);
      
      // Multiple mints and burns
      await erc20Contract.testMint(account1, 1000n);
      await erc20Contract.testMint(account2, 2000n);
      await erc20Contract.testBurn(account1, 500n);
      await erc20Contract.testMint(account1, 1500n);
      await erc20Contract.testBurn(account2, 1000n);

      expect(await erc20Contract.balanceOf(account1)).to.equal(2000n); // 1000 - 500 + 1500
      expect(await erc20Contract.balanceOf(account2)).to.equal(1000n); // 2000 - 1000
    });
  });

  describe("Test Transfer From", function() {
    it("should transfer from account 1 to account 2 if all actions is fulfilled", async function () {
      const amountToTransfer = 10n;
      const {erc20Contract, deployer, account1, account2} = await loadFixture(deployERC20Contract);

      const balanceOfAccount1BeforeMint = await erc20Contract.balanceOf(account1);
      await erc20Contract.testMint(account1, amountToTransfer);

      expect(await erc20Contract.balanceOf(account1)).to.equal(balanceOfAccount1BeforeMint + amountToTransfer);

      await erc20Contract.connect(account1).approve(deployer, amountToTransfer);

      const balanceOfAccount1BeforeTransfer = await erc20Contract.balanceOf(account1);
      await erc20Contract.transferFrom(account1, account2, amountToTransfer);

      expect(await erc20Contract.balanceOf(account1)).to.be.equal(balanceOfAccount1BeforeTransfer - amountToTransfer);
      expect(await erc20Contract.balanceOf(account2)).to.be.equal(amountToTransfer);
    });
  });
});