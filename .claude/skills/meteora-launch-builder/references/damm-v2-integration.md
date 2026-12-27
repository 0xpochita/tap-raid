# DAMM v2 integration

A graduated DBC pool becomes a DAMM v2 pool. Code targets `@meteora-ag/cp-amm-sdk@1.5.1` with
web3.js v1, and was type-checked on 2026-12-27. Method details: official skill,
`references/damm-v2.md`.

## Basics

- `new CpAmm(connection)` takes one argument.
- A position is an NFT, not an LP token. Whoever holds the NFT controls the position.
- `CollectFeeMode` here is a different enum from the DBC one. Never pass one to the other.
- Liquidity from a DBC migration is split into two positions, for the partner and the creator. The
  permanently locked part cannot be withdrawn, but it can still earn fees.

## Swap

```ts
import BN from "bn.js";
import { getMint } from "@solana/spl-token";
import { Connection, PublicKey } from "@solana/web3.js";
import { CpAmm, SwapMode, getCurrentPoint, getTokenProgram } from "@meteora-ag/cp-amm-sdk";

type SwapRequest = {
  payer: PublicKey;
  pool: PublicKey;
  inputMint: PublicKey;
  amountIn: BN;
  slippageBps: number;
};

export async function buildDammSwap(connection: Connection, request: SwapRequest) {
  const { payer, pool, inputMint, amountIn, slippageBps } = request;
  const cpAmm = new CpAmm(connection);
  const poolState = await cpAmm.fetchPoolState(pool);
  const isInputA = inputMint.equals(poolState.tokenAMint);
  if (!isInputA && !inputMint.equals(poolState.tokenBMint)) {
    throw new Error("Input token is not in this pool");
  }

  const tokenAProgram = getTokenProgram(poolState.tokenAFlag);
  const tokenBProgram = getTokenProgram(poolState.tokenBFlag);
  const [mintA, mintB, { epoch }] = await Promise.all([
    getMint(connection, poolState.tokenAMint, "confirmed", tokenAProgram),
    getMint(connection, poolState.tokenBMint, "confirmed", tokenBProgram),
    connection.getEpochInfo(),
  ]);
  const infoA = { mint: mintA, currentEpoch: epoch };
  const infoB = { mint: mintB, currentEpoch: epoch };

  const swapMode = SwapMode.ExactIn;
  const quote = cpAmm.getQuote2({
    inputTokenMint: inputMint,
    slippage: slippageBps,
    currentPoint: await getCurrentPoint(connection, poolState.activationType),
    poolState,
    inputTokenInfo: isInputA ? infoA : infoB,
    outputTokenInfo: isInputA ? infoB : infoA,
    tokenADecimal: mintA.decimals,
    tokenBDecimal: mintB.decimals,
    hasReferral: false,
    swapMode,
    amountIn,
  });
  if (!quote.minimumAmountOut) throw new Error("Quote has no minimum");

  const transaction = await cpAmm.swap2({
    payer,
    pool,
    inputTokenMint: inputMint,
    outputTokenMint: isInputA ? poolState.tokenBMint : poolState.tokenAMint,
    tokenAMint: poolState.tokenAMint,
    tokenBMint: poolState.tokenBMint,
    tokenAVault: poolState.tokenAVault,
    tokenBVault: poolState.tokenBVault,
    tokenAProgram,
    tokenBProgram,
    referralTokenAccount: null,
    swapMode,
    amountIn,
    minimumAmountOut: quote.minimumAmountOut,
  });
  return { transaction, quote };
}
```

**Slippage units differ inside this SDK.** The old `getQuote` takes percent. `getQuote2` takes basis
points, although its field is also called `slippage`: 100 means 1%. Passing 1 to `getQuote2` allows
only 0.01% and most swaps fail with `ExceededSlippage`. The official skill shows `getQuote`.

## In a Next.js frontend

1. Build the transaction in a Route Handler or Server Action, where the RPC key stays private.
2. Validate every input on the server: addresses, amount, slippage and network.
3. Set `feePayer` and `recentBlockhash`, then return
   `transaction.serialize({ requireAllSignatures: false }).toString("base64")` with the quote.
4. Show the amount, minimum received, fee and network. Let the user confirm.
5. The browser wallet signs. The server never holds a user's key.
6. Confirm the signature, then read balances again.

If a transaction needs an extra keypair, sign with it on the server using `partialSign` before
returning it.

## Positions and fees

```ts
import { Connection, PublicKey } from "@solana/web3.js";
import { CpAmm, getTokenProgram, getUnClaimLpFee } from "@meteora-ag/cp-amm-sdk";

export async function readPositions(connection: Connection, pool: PublicKey, owner: PublicKey) {
  const cpAmm = new CpAmm(connection);
  const poolState = await cpAmm.fetchPoolState(pool);
  const positions = await cpAmm.getUserPositionByPool(pool, owner);
  return positions.map(({ position, positionNftAccount, positionState }) => ({
    position,
    positionNftAccount,
    unclaimed: getUnClaimLpFee(poolState, positionState),
    lockedForGood: positionState.permanentLockedLiquidity,
  }));
}

export async function buildFeeClaim(connection: Connection, pool: PublicKey, owner: PublicKey) {
  const cpAmm = new CpAmm(connection);
  const poolState = await cpAmm.fetchPoolState(pool);
  const [largest] = await cpAmm.getUserPositionByPool(pool, owner);
  if (!largest) throw new Error("This wallet has no position in the pool");
  return cpAmm.claimPositionFee({
    owner,
    pool,
    position: largest.position,
    positionNftAccount: largest.positionNftAccount,
    tokenAVault: poolState.tokenAVault,
    tokenBVault: poolState.tokenBVault,
    tokenAMint: poolState.tokenAMint,
    tokenBMint: poolState.tokenBMint,
    tokenAProgram: getTokenProgram(poolState.tokenAFlag),
    tokenBProgram: getTokenProgram(poolState.tokenBFlag),
  });
}
```

For adding liquidity, follow the deposit flow in the official reference: `getDepositQuote`, then
`addLiquidity`, or `createPositionAndAddLiquidity` with a new position NFT keypair that also signs.

Warn before `permanentLockPosition`. It cannot be undone.

## Data

Read the chain for anything that affects a transaction. For lists and charts use the DAMM v2 API at
`https://damm-v2.datapi.meteora.ag`. Its devnet coverage is not verified.
