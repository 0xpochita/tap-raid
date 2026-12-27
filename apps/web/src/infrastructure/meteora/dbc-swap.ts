import { deriveDbcPoolAuthority } from "@meteora-ag/dynamic-bonding-curve-sdk";
import type { SwapMode, createDbcProgram } from "@meteora-ag/dynamic-bonding-curve-sdk";
import {
  NATIVE_MINT,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createCloseAccountInstruction,
  createSyncNativeInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { SystemProgram, Transaction } from "@solana/web3.js";
import type { PublicKey } from "@solana/web3.js";
import type BN from "bn.js";
import type { PoolState } from "./chain-reader.ts";

type SwapOrder = {
  owner: PublicKey;
  address: PublicKey;
  pool: Pick<PoolState, "baseMint" | "baseVault" | "quoteVault" | "config">;
  swapBaseForQuote: boolean;
  swapMode: SwapMode;
  amountIn: BN;
  minimumAmountOut: BN;
};

const openAccount = (owner: PublicKey, account: PublicKey, mint: PublicKey) =>
  createAssociatedTokenAccountIdempotentInstruction(owner, account, owner, mint);

export async function buildSwap(
  program: ReturnType<typeof createDbcProgram>,
  { owner, address, pool, swapBaseForQuote, swapMode, amountIn, minimumAmountOut }: SwapOrder,
) {
  const coins = getAssociatedTokenAddressSync(pool.baseMint, owner);
  const wrapped = getAssociatedTokenAddressSync(NATIVE_MINT, owner);
  const transaction = new Transaction().add(openAccount(owner, wrapped, NATIVE_MINT));
  if (!swapBaseForQuote) {
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: owner,
        toPubkey: wrapped,
        lamports: BigInt(amountIn.toString()),
      }),
      createSyncNativeInstruction(wrapped),
      openAccount(owner, coins, pool.baseMint),
    );
  }
  const swap = await program.methods
    .swap2({ amount0: amountIn, amount1: minimumAmountOut, swapMode })
    .accountsPartial({
      baseMint: pool.baseMint,
      quoteMint: NATIVE_MINT,
      pool: address,
      baseVault: pool.baseVault,
      quoteVault: pool.quoteVault,
      config: pool.config,
      poolAuthority: deriveDbcPoolAuthority(),
      referralTokenAccount: null,
      inputTokenAccount: swapBaseForQuote ? coins : wrapped,
      outputTokenAccount: swapBaseForQuote ? wrapped : coins,
      payer: owner,
      tokenBaseProgram: TOKEN_PROGRAM_ID,
      tokenQuoteProgram: TOKEN_PROGRAM_ID,
    })
    .instruction();
  return transaction.add(swap, createCloseAccountInstruction(wrapped, owner, owner));
}
