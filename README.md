# Zeroknowledge-Tornado-Project
zero-knowledge-tornado-project is a browser-based educational simulator demonstrating privacy-preserving crypto mixers. Users deposit funds to generate a cryptographic commitment, view a live Merkle tree, and withdraw anonymously via a zero-knowledge proof. Features a linkage-attack demo, double-spend prevention, and Web Crypto SHA-256.

Website link:https://zkp-educational-website.vercel.app/

## 🚀 Features

*   **Cryptographic Commitments:** Deposit funds by generating a secure, local secret and nullifier, submitting only their SHA-256 hash (the commitment) to the mixer.
*   **Live Merkle Tree Explorer:** Watch your cryptographic commitment get inserted into a visual Merkle tree structure dynamically.
*   **Anonymous Withdrawals via ZKP:** Prove ownership of an unspent deposit and withdraw to a clean address using a simulated Zero-Knowledge Proof—without revealing which original deposit was yours.
*   **Nullifier-Based Double-Spend Prevention:** Experience how smart contracts prevent a user from withdrawing the same deposit twice using a nullifier registry.
*   **Linkage-Attack Demo:** An interactive simulation showing how poor operational security (like matching deposit/withdrawal amounts or timings) can compromise user privacy.
*   **"Color-Blind Friend" ZKP Game:** An integrated challenge-response mini-game that fundamentally explains the conceptual logic of Zero-Knowledge Proofs.

---

## 🛠️ Tech Stack

*   **Frontend:** HTML5, CSS3, JavaScript (ES6+)
*   **Cryptography:** Web Crypto API (Native browser SHA-256 implementation)
*   **UI/UX:** Responsive layout with dynamic state updates and interactive visual tree rendering

---

## 📂 Project Structure

```text
├── index.html          # Main application interface & layout
├── css/
│   └── styles.css      # Custom dashboard styling & animations
└── js/
    ├── app.js          # Core application logic & state management
    ├── crypto.js       # SHA-256 hashing & commitment generation
    └── merkleTree.js   # Merkle tree structural logic & visual mapping
