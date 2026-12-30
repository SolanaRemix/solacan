export async function signCloseTransaction(args: {
  owner: string;
  blockhash: string;
  accounts: { pubkey: string; programId: string }[];
  signTransaction: (tx: unknown) => Promise<{ serialize: () => Uint8Array }>;
}) {
  const { Buffer } = await import("buffer");
  const web3 = await import("@solana/web3.js");
  const tx = new web3.Transaction();
  const owner = new web3.PublicKey(args.owner);
  tx.feePayer = owner;
  tx.recentBlockhash = args.blockhash;
  for (const account of args.accounts) {
    tx.add(
      new web3.TransactionInstruction({
        programId: new web3.PublicKey(account.programId),
        keys: [
          { pubkey: new web3.PublicKey(account.pubkey), isSigner: false, isWritable: true },
          { pubkey: owner, isSigner: false, isWritable: true },
          { pubkey: owner, isSigner: true, isWritable: false },
        ],
        data: Buffer.from([9]),
      }),
    );
  }
  const signed = await args.signTransaction(tx);
  return Buffer.from(signed.serialize()).toString("base64");
}
