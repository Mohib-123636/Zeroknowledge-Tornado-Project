// =============================================================
// ZK Mixer core cryptography — pure, dependency-free helpers.
// Uses the Web Crypto API (crypto.subtle) for REAL SHA-256.
// =============================================================

/** Convert an ArrayBuffer to a lowercase hex string. */
function bufToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

/** Real SHA-256 of a UTF-8 string, returned as hex. */
export async function sha256(message: string): Promise<string> {
  const data = new TextEncoder().encode(message)
  const digest = await crypto.subtle.digest("SHA-256", data)
  return bufToHex(digest)
}

/** Hash two tree nodes together (concatenate the hex, then SHA-256). */
export async function hashPair(left: string, right: string): Promise<string> {
  return sha256(left + right)
}

/** Cryptographically-random hex string of n bytes. */
export function randomHex(bytes = 16): string {
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

/**
 * A Tornado-style commitment binds a secret to a nullifier.
 *   commitment   = SHA256(secret || nullifier)   -> stored in the pool/tree
 *   nullifierHash = SHA256(nullifier)             -> revealed on withdrawal
 */
export async function makeCommitment(secret: string, nullifier: string) {
  const commitment = await sha256(secret + nullifier)
  const nullifierHash = await sha256(nullifier)
  return { commitment, nullifierHash }
}

export async function computeNullifierHash(nullifier: string): Promise<string> {
  return sha256(nullifier)
}

// ----------------------------- Merkle Tree ---------------------------------

export interface MerkleTree {
  /** levels[0] = leaves, last level = [root] */
  levels: string[][]
  root: string
}

export interface MerkleProofStep {
  /** sibling hash needed at this level */
  sibling: string
  /** is the sibling on the right (true) or left (false) of our node */
  siblingIsRight: boolean
}

export interface MerkleProof {
  leaf: string
  leafIndex: number
  path: MerkleProofStep[]
  root: string
}

const EMPTY_LEAF = "0".repeat(64)

/** Build a full binary Merkle tree from an ordered list of leaf hashes. */
export async function buildMerkleTree(leaves: string[]): Promise<MerkleTree> {
  if (leaves.length === 0) {
    return { levels: [[EMPTY_LEAF]], root: EMPTY_LEAF }
  }

  let current = [...leaves]
  const levels: string[][] = [current]

  while (current.length > 1) {
    const next: string[] = []
    for (let i = 0; i < current.length; i += 2) {
      const left = current[i]
      // Duplicate the last node when a level has an odd count.
      const right = i + 1 < current.length ? current[i + 1] : current[i]
      next.push(await hashPair(left, right))
    }
    levels.push(next)
    current = next
  }

  return { levels, root: current[0] }
}

/** Produce a Merkle proof (sibling path) for the leaf at a given index. */
export function getMerkleProof(tree: MerkleTree, leafIndex: number): MerkleProof {
  const path: MerkleProofStep[] = []
  let index = leafIndex

  for (let level = 0; level < tree.levels.length - 1; level++) {
    const nodes = tree.levels[level]
    const isRightNode = index % 2 === 1
    const siblingIndex = isRightNode ? index - 1 : index + 1
    // If sibling is out of bounds (odd count) we duplicated this node.
    const sibling = siblingIndex < nodes.length ? nodes[siblingIndex] : nodes[index]
    path.push({ sibling, siblingIsRight: !isRightNode })
    index = Math.floor(index / 2)
  }

  return {
    leaf: tree.levels[0][leafIndex],
    leafIndex,
    path,
    root: tree.root,
  }
}

/**
 * Verifier: recompute the root from a leaf + sibling path WITHOUT knowing
 * any other leaf. Returns the computed root and whether it matches.
 */
export async function verifyMerkleProof(
  proof: MerkleProof,
): Promise<{ computedRoot: string; valid: boolean }> {
  let hash = proof.leaf
  for (const step of proof.path) {
    hash = step.siblingIsRight
      ? await hashPair(hash, step.sibling)
      : await hashPair(step.sibling, hash)
  }
  return { computedRoot: hash, valid: hash === proof.root }
}

/** Shorten a hash for display, e.g. 0xabcd…1234 */
export function shortHash(hash: string, lead = 6, tail = 6): string {
  if (!hash) return ""
  if (hash.length <= lead + tail) return hash
  return `${hash.slice(0, lead)}…${hash.slice(-tail)}`
}
