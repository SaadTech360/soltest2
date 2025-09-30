import { anyValue } from "@nomicfoundation/hardhat-chai-matchers/withArgs";
import {
  time,
  loadFixture,
} from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { expect } from "chai";
import hre from "hardhat";

// v3: import { network } from "hardhat"
// v3: const { ethers } = network.connect()

describe("CustomERC20", function () {
    // We define a fixture to reuse the same setup in every test.
    // We use loadFixture to run this setup once, snapshot that state,
    // and reset Hardhat Network to that snapshot in every test.
  async function deployERC20Contract() {
    // address deployer = adddress(0x1)   -----> ref: solidity
    const[ deployer, account1, account2, otherAccount ] = await hre.ethers.getSigners();
    const name = "SPARK";
    const symbol = "SPK";
    const decimals = 18n;

    // use deployedtokenA and deployedtokenB with rates to deploy TokenSwap Contract
    const erc20 = await hre.ethers.getContractFactory("CustomERC20");
    const erc20Contract = await erc20.deploy(name, symbol, decimals,deployer);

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
    it("should deploy erc20 Contract with appropraite params", async function () {
        const {erc20Contract, name, symbol, decimals} = await loadFixture(deployERC20Contract);


        expect(await erc20Contract.name()).to.be.equal(name);
        expect(await erc20Contract.symbol()).to.be.equal(symbol);
        expect(await erc20Contract.decimals()).to.be.equal(decimals);

        expect(await erc20Contract.totalSupply()).to.be.equal(18000n);
        expect(await erc20Contract.balanceOf(await erc20Contract.getAddress())).to.be.equal(0n);
    })

    // more test cases

    // more test cases
  });

  describe("Test Transfer From", function() {
    it("should transfer from account 1 to account 2 if all actions is fullfiled", async function () {
        const amountToTransfer = 10n;

        const {erc20Contract, deployer, account1, account2} = await loadFixture(deployERC20Contract);

        // transfer from acont1 to acoun2
        // account1 must 
        // - have sufficient balance ✅
        // - must not be address Zero ✅
        // must grant approval to account 2

        const balanceOfAccount1BeforeMint = await erc20Contract.balanceOf(account1);

        await erc20Contract.testMint(account1, amountToTransfer);

        expect(await erc20Contract.balanceOf(account1)).to.equal(balanceOfAccount1BeforeMint + amountToTransfer);

        await erc20Contract.connect(account1).approve(deployer, amountToTransfer);

        // 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266

        const balanceOfAccount1BeforeTransfer = await erc20Contract.balanceOf(account1);

        await erc20Contract.transferFrom(account1, account2, amountToTransfer);

        expect(await erc20Contract.balanceOf(account1)).to.be.equal(balanceOfAccount1BeforeTransfer - amountToTransfer);
        expect(await erc20Contract.balanceOf(account2)).to.be.equal(amountToTransfer)
    });
  });

    describe("Test Mint Function", function() {
    it("should mint tokens by to valid address", async function () {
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
        .to.be.revertedWithCustomError(erc20Contract, "InvalidReceiver")
    });


  });

  describe("Burn Function", function() {
    it("should burn tokens of a valic address", async function () {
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
        .to.be.revertedWithCustomError(erc20Contract, "InvalidSender")
    });

    it("should revert when burning more than balance", async function () {
      const { erc20Contract, account1 } = await loadFixture(deployERC20Contract);
      const mintAmount = 1000n;
      const burnAmount = 1500n;

      await erc20Contract.testMint(account1, mintAmount);

      await expect(erc20Contract.testBurn(account1, burnAmount))
        .to.be.revertedWithCustomError(erc20Contract, "InsufficientBalance")
    });

  

    it("should handle full balance burn correctly", async function () {
      const { erc20Contract, account1 } = await loadFixture(deployERC20Contract);
      const mintAmount = 1000n;

      await erc20Contract.testMint(account1, mintAmount);
      await erc20Contract.testBurn(account1, mintAmount);

      expect(await erc20Contract.balanceOf(account1)).to.equal(0n);
      expect(await erc20Contract.totalSupply()).to.equal(18000n); 
    });

   
  });


  // describe("Swap Token A to B", function () {

  //   it("Should work if amount to sawp is greater than 0 and both tokens have sufficient balance", async function () {
  //       const amountA = 1n;
  //       // 1A == 100B

  //       const {deployedTokenSwapContract, deployedTokenA, deployedTokenB, account1, account2, rateAB} = await loadFixture(deployTokenSwapContract);

  //       const balanceOfAccount1BeforeMint = await deployedTokenA.balanceOf(account1);

  //       const tokenSwapAddr = await deployedTokenSwapContract.getAddress();
  //       // console.log(balanceOfAccount1BeforeMint);

  //       // mint token a to account 1
  //       await deployedTokenA.testMint(account1, amountA);

  //       expect(await deployedTokenA.balanceOf(account1)).to.equal(balanceOfAccount1BeforeMint + amountA);

  //       // approving token swap to spend funds
  //       await deployedTokenA.connect(account1).approve(tokenSwapAddr, amountA);

  //       //0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
  //       //0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266

  //       const tokenBAddr = await deployedTokenB.getAddress();
        
  //       // add sufficient tokens to tokenB contract
  //       await deployedTokenB.testMint(tokenBAddr, amountA * rateAB);



  //       // console.log(await deployedTokenB.balanceOf(tokenBAddr), await deployedTokenB.balanceOf("0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"))
  //       expect(await deployedTokenSwapContract.connect(account1).swapAtoB(amountA))
  //       .to.emit(deployTokenSwapContract, 'Swap')
  //       .withArgs(deployedTokenA, deployedTokenB,account1, amountA);

  //       expect(await deployedTokenSwapContract.connect(account1).swapAtoB(amountA))
  //       .to.be.revertedWithCustomError(deployedTokenSwapContract, "TOKEN_A_TRANSFER_FAILED");

  //   });

  // });
})