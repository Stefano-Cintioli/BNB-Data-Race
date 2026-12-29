export const categories = [
  'RWA & Stablecoins',
  'Payments & Scale',
  'AI Agents Onchain',
  'Privacy & Post-Quantum',
  'DeFi & Fundamentals',
] as const

export type Category = (typeof categories)[number]

export interface Question {
  id: string
  category: Category
  prompt: string
  answers: [string, string]
  correct: 0 | 1
  explanation: string
  source: string
  date: string
  url?: string
}

// “Reviewed” dates refer to the version consulted for this game, not publication.
const reviewed = 'Reviewed Dec 2026'
const docs = (title: string, path: string) => ({
  source: `BNB Chain · ${title}`,
  date: reviewed,
  url: `https://docs.bnbchain.org/${path}/`,
})

// Allium's 26 Nov 2026 report covers Nov 2025 through Oct 2026.
const allium = {
  source: 'Allium · BNB Chain RWAs',
  date: 'Data to 31 Oct 2026',
  url: 'https://www.allium.so/reports/bnb-chain-rwa-ecosystem',
}
const cas20 = {
  source: 'BNB Chain · Introducing CAS20',
  date: '9 Dec 2026',
  url: 'https://www.bnbchain.org/en/blog/introducing-cas20-a-token-standard-for-stablecoins-and-rwas',
}
const paymentLane = {
  source: 'BNB Chain · BEP-703 draft',
  date: '17 Jul 2026',
  url: 'https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP-703.md',
}
const supply = {
  source: 'DeFiLlama · Stablecoin supply',
  date: reviewed,
  url: 'https://github.com/DefiLlama/peggedassets-server#readme',
}
const smartChain = docs('BSC overview', 'bnb-smart-chain/overview')
const opBNB = docs('opBNB overview', 'bnb-opbnb/overview')
const newL1 = docs('New L1 overview', 'newl1/overview')
const agentSDK = docs('BNB Agent SDK', 'developer-kit/bnbagent-sdk')
const agentStudio = docs('BNB Agent Studio', 'developer-kit/bnbchain-studio')
const payments = docs('MPP SDK', 'developer-kit/mpp-sdk')
const shieldedPool = docs('Shielded pool design', 'newl1/core-concepts/privacy')
const signatures = docs('Post-quantum phase 0', 'post-quantum/phase-0/overview')

// To add a gate, copy an object and give it a unique, permanent id.
// Set correct to 0 for the first answer or 1 for the second. Lanes shuffle in play.
// A shared citation such as ...allium fills in source and date together.
export const questions: Question[] = [
  {
    id: 'rwa-wallets',
    category: 'RWA & Stablecoins',
    prompt: 'What did Allium count at ~1.1M on BNB Chain as of Oct 2026?',
    answers: ['RWA transfers', 'RWA wallets'],
    correct: 1,
    explanation:
      'Allium counted about 1.1 million wallets holding tokenized real-world assets on BNB Chain.',
    ...allium,
  },
  {
    id: 'rwa-cap',
    category: 'RWA & Stablecoins',
    prompt: 'What did $6.10B measure for BNB Chain RWAs as of Oct 2026?',
    answers: ['Market cap', 'Daily transfers'],
    correct: 0,
    explanation:
      'The $6.10 billion figure measured the combined market value of tokenized real-world assets on BNB Chain.',
    ...allium,
  },
  {
    id: 'rwa-growth',
    category: 'RWA & Stablecoins',
    prompt: 'BNB Chain’s 7.5× RWA growth compared which periods?',
    answers: ['Month to month', 'Year to year'],
    correct: 1,
    explanation:
      'Allium compared BNB Chain’s RWA market cap at the end of October 2026 with its value a year earlier.',
    ...allium,
  },
  {
    id: 'cas20-compliance',
    category: 'RWA & Stablecoins',
    prompt: 'What can a CAS20 issuer use to limit who receives tokens?',
    answers: ['Compliance lists', 'Gas prices'],
    correct: 0,
    explanation:
      'CAS20 is an open, EVM-equivalent token standard with built-in compliance lists and permissions.',
    ...cas20,
  },
  {
    id: 'cas20-memo',
    category: 'RWA & Stablecoins',
    prompt: 'Where can a CAS20 payment carry an invoice reference?',
    answers: ['Token symbol', 'Payment memo'],
    correct: 1,
    explanation: 'A payment memo lets a merchant match a transfer to the invoice it pays.',
    ...cas20,
  },

  {
    id: 'payment-lane',
    category: 'Payments & Scale',
    prompt: 'What would BSC’s proposed payment lane reserve?',
    answers: ['Block capacity', 'Token prices'],
    correct: 0,
    explanation:
      'BEP-703 proposes setting aside some gas in each block so payments can still go through when BSC gets busy.',
    ...paymentLane,
  },
  {
    id: 'opbnb-layer',
    category: 'Payments & Scale',
    prompt: 'Which network scales BNB Smart Chain as a Layer 2?',
    answers: ['BNB Greenfield', 'opBNB'],
    correct: 1,
    explanation: 'opBNB processes transactions on a second layer and posts data back to BNB Smart Chain.',
    ...opBNB,
  },
  {
    id: 'opbnb-batches',
    category: 'Payments & Scale',
    prompt: 'How does opBNB reduce the load on BSC?',
    answers: ['Batch transfers', 'Skip signatures'],
    correct: 0,
    explanation:
      'opBNB bundles transactions into batches so users can share the cost of posting data to BSC.',
    ...opBNB,
  },
  {
    id: 'small-transfers',
    category: 'Payments & Scale',
    prompt: 'What helps keep a small tip affordable on BSC?',
    answers: ['Longer addresses', 'Low network fees'],
    correct: 1,
    explanation: 'Low fees leave more of a small payment budget available for the tip itself.',
    ...smartChain,
  },
  {
    id: 'mpp-fees',
    category: 'Payments & Scale',
    prompt: 'Who pays gas when an MPP server settles a payment?',
    answers: ['Server signer', 'Buyer only'],
    correct: 0,
    explanation:
      'With server-side settlement, the buyer authorizes the payment and the server’s signer covers the gas.',
    ...payments,
  },

  {
    id: 'agent-pay-per-call',
    category: 'AI Agents Onchain',
    prompt: 'An agent buys one API result. What billing model fits?',
    answers: ['Annual plan', 'Pay per request'],
    correct: 1,
    explanation:
      'A service built with BNB Agent Studio can charge an agent each time it requests a result.',
    ...agentStudio,
  },
  {
    id: 'agent-escrow',
    category: 'AI Agents Onchain',
    prompt: 'What can hold payment while an agent works on a job?',
    answers: ['Onchain escrow', 'Job description'],
    correct: 0,
    explanation: 'Escrow holds the client’s funds until the job meets the agreed payment conditions.',
    ...agentSDK,
  },
  {
    id: 'agent-policy',
    category: 'AI Agents Onchain',
    prompt: 'Which can enforce payment rules before an agent signs?',
    answers: ['Chat history', 'Wallet policy'],
    correct: 1,
    explanation: 'The wallet can refuse a signing request that falls outside the agent’s permissions.',
    ...docs('Agent SDK security', 'developer-kit/bnbagent-sdk/security'),
  },
  {
    id: 'agent-new-l1',
    category: 'AI Agents Onchain',
    prompt: 'Which design targets AI agents and high-frequency trading?',
    answers: ['New L1', 'BNB Greenfield'],
    correct: 0,
    explanation:
      'New L1 targets fast trading, real-time payments, private finance and work that AI agents carry out onchain.',
    ...newL1,
  },
  {
    id: 'agent-identity',
    category: 'AI Agents Onchain',
    prompt: 'What helps people find a registered onchain agent?',
    answers: ['Gas limit', 'Identity token'],
    correct: 1,
    explanation:
      'The BNB Agent SDK lets developers register a unique identity token so others can discover their agent.',
    ...agentSDK,
  },

  {
    id: 'privacy-disclosure',
    category: 'Privacy & Post-Quantum',
    prompt: 'In “Public Settlement, Private Books”, what gets revealed?',
    answers: ['Only what’s needed', 'Every account'],
    correct: 0,
    explanation: 'The whitepaper’s principle is to verify what matters and reveal only what is necessary.',
    source: 'BNB Chain · Privacy whitepaper',
    date: '14 Dec 2026',
    url: 'https://www.bnbchain.org/en/blog/introducing-bnb-chains-privacy-whitepaper-public-settlement-private-books',
  },
  {
    id: 'privacy-atomiccall',
    category: 'Privacy & Post-Quantum',
    prompt: 'What could a shielded pool reach through AtomicCall?',
    answers: ['A private key', 'A public contract'],
    correct: 1,
    explanation:
      'The AtomicCall design lets users call an approved public smart contract from a shielded pool.',
    ...shieldedPool,
  },
  {
    id: 'hooke-testnet',
    category: 'Privacy & Post-Quantum',
    prompt: 'Where did BSC’s Hooke upgrade go live in Dec 2026?',
    answers: ['Chapel testnet', 'BSC mainnet'],
    correct: 0,
    explanation:
      'Hooke activated on Chapel testnet on December 21, with BSC mainnet targeted for January 2027.',
    ...docs('Hooke upgrade', 'announce/hooke-bsc'),
  },
  {
    id: 'hooke-signatures',
    category: 'Privacy & Post-Quantum',
    prompt: 'Are Hooke’s post-quantum signatures mandatory?',
    answers: ['Yes, for everyone', 'No, opt in'],
    correct: 1,
    explanation:
      'Smart accounts can choose to check post-quantum signatures while existing wallets keep working.',
    ...signatures,
  },
  {
    id: 'hooke-risk',
    category: 'Privacy & Post-Quantum',
    prompt: 'How did BSC describe the quantum risk in Dec 2026?',
    answers: ['Theoretical risk', 'Ongoing theft'],
    correct: 0,
    explanation:
      'The upgrade prepares for a future quantum threat and requires no emergency transfer of existing funds.',
    ...signatures,
  },

  {
    id: 'defi-bsc',
    category: 'DeFi & Fundamentals',
    prompt: 'Which is BNB Chain’s general-purpose EVM Layer 1?',
    answers: ['opBNB', 'BNB Smart Chain'],
    correct: 1,
    explanation: 'BNB Smart Chain (BSC) runs smart contracts built for the Ethereum Virtual Machine.',
    ...smartChain,
  },
  {
    id: 'defi-storage',
    category: 'DeFi & Fundamentals',
    prompt: 'Which network is designed for decentralized file storage?',
    answers: ['BNB Greenfield', 'opBNB'],
    correct: 0,
    explanation: 'BNB Greenfield lets people store data and manage access to their files.',
    ...docs('Greenfield overview', 'bnb-greenfield/introduction'),
  },
  {
    id: 'defi-bnb',
    category: 'DeFi & Fundamentals',
    prompt: 'What native asset does New L1 use for gas?',
    answers: ['A new token', 'BNB'],
    correct: 1,
    explanation: 'New L1 complements BSC and uses BNB as its native asset without issuing a new token.',
    ...newL1,
  },
  {
    id: 'defi-tvl',
    category: 'DeFi & Fundamentals',
    prompt: 'Which DeFiLlama metric tracks value locked in protocols?',
    answers: ['TVL', 'Stablecoin supply'],
    correct: 0,
    explanation: 'Total value locked (TVL) measures the value of assets deposited in DeFi protocols.',
    source: 'DeFiLlama · TVL adapters',
    date: reviewed,
    url: 'https://github.com/DefiLlama/DefiLlama-Adapters#readme',
  },
  {
    id: 'defi-supply',
    category: 'DeFi & Fundamentals',
    prompt: 'Which metric includes stablecoins sitting in BSC wallets?',
    answers: ['DEX volume', 'Stablecoin supply'],
    correct: 1,
    explanation:
      'Stablecoin supply includes circulating tokens even when holders leave them in their wallets.',
    ...supply,
  },
]

// Extra concepts keep all eight gates distinct when a player picks one category.
export const bonusQuestions: Question[] = [
  {
    id: 'rwa-meaning',
    category: 'RWA & Stablecoins',
    prompt: 'What does RWA stand for in tokenization?',
    answers: ['Real-world asset', 'Retail wallet app'],
    correct: 0,
    explanation: 'An RWA token represents a real-world asset or a claim on one, such as a share in a fund.',
    ...allium,
  },
  {
    id: 'stablecoin-peg',
    category: 'RWA & Stablecoins',
    prompt: 'What does a dollar-pegged stablecoin aim to track?',
    answers: ['BNB’s price', 'The US dollar'],
    correct: 1,
    explanation:
      'A peg sets a price target, though the token’s actual market price can move away from that target.',
    ...supply,
  },
  {
    id: 'cas20-compatibility',
    category: 'RWA & Stablecoins',
    prompt: 'Which execution environment does CAS20 target?',
    answers: ['Ethereum VM', 'Java VM'],
    correct: 0,
    explanation:
      'CAS20 targets the Ethereum Virtual Machine, the environment that runs smart contracts on BSC.',
    ...cas20,
  },

  {
    id: 'payments-priority',
    category: 'Payments & Scale',
    prompt: 'Would BSC’s proposed lane guarantee my transfer goes first?',
    answers: ['Yes, always', 'No guarantee'],
    correct: 1,
    explanation:
      'BEP-703 reserves capacity for payments as a group while keeping the usual transaction ordering rules.',
    ...paymentLane,
  },
  {
    id: 'opbnb-stack',
    category: 'Payments & Scale',
    prompt: 'Which software stack powers opBNB?',
    answers: ['OP Stack', 'Cosmos SDK'],
    correct: 0,
    explanation: 'opBNB uses the OP Stack to build a rollup that settles on BSC.',
    ...opBNB,
  },
  {
    id: 'mpp-split',
    category: 'Payments & Scale',
    prompt: 'How can MPP pay a creator and platform in one purchase?',
    answers: ['Two subscriptions', 'Split the payment'],
    correct: 1,
    explanation: 'MPP supports dividing a payment between recipients such as a creator and a marketplace.',
    ...payments,
  },

  {
    id: 'agent-studio',
    category: 'AI Agents Onchain',
    prompt: 'Which tool can turn an agent description into an app?',
    answers: ['BNB Agent Studio', 'Block explorer'],
    correct: 0,
    explanation:
      'BNB Agent Studio turns a description into a TypeScript project that a developer can run and edit.',
    ...agentStudio,
  },
  {
    id: 'agent-job',
    category: 'AI Agents Onchain',
    prompt: 'What should an agent check before submitting paid work?',
    answers: ['Token logo', 'Job funding'],
    correct: 1,
    explanation:
      'The Agent SDK checks that the client has funded the job and that the budget covers the service price.',
    ...docs('Agent SDK security', 'developer-kit/bnbagent-sdk/security'),
  },
  {
    id: 'agent-payment-required',
    category: 'AI Agents Onchain',
    prompt: 'Which HTTP response asks an agent for payment?',
    answers: ['402', '404'],
    correct: 0,
    explanation:
      'An MPP service can send “402 Payment Required” to explain how an agent can pay for a request.',
    ...payments,
  },

  {
    id: 'privacy-amount',
    category: 'Privacy & Post-Quantum',
    prompt: 'What can a shielded transfer keep private?',
    answers: ['The chain’s name', 'Amount sent'],
    correct: 1,
    explanation:
      'The shielded pool design keeps the asset and amount of a private transfer out of public view.',
    ...shieldedPool,
  },
  {
    id: 'privacy-proof',
    category: 'Privacy & Post-Quantum',
    prompt: 'How could a wallet prove a private spend is valid?',
    answers: ['Zero-knowledge proof', 'Post its history'],
    correct: 0,
    explanation:
      'A zero-knowledge proof can show the spender controls the funds while keeping the payment details private.',
    ...shieldedPool,
  },
  {
    id: 'privacy-smart-account',
    category: 'Privacy & Post-Quantum',
    prompt: 'Where can a wallet create a post-quantum signature?',
    answers: ['Only in a block', 'Offchain'],
    correct: 1,
    explanation:
      'The wallet signs offchain and a smart account can use Hooke’s tools to check the signature onchain.',
    ...signatures,
  },

  {
    id: 'defi-volume',
    category: 'DeFi & Fundamentals',
    prompt: 'Which metric tracks the value of swaps over a day?',
    answers: ['Daily DEX volume', 'TVL'],
    correct: 0,
    explanation: 'Daily DEX volume adds up the value traded on decentralized exchanges during that day.',
    source: 'DeFiLlama · Volume adapters',
    date: reviewed,
    url: 'https://github.com/DefiLlama/dimension-adapters#readme',
  },
  {
    id: 'defi-evm',
    category: 'DeFi & Fundamentals',
    prompt: 'What does EVM compatibility help builders reuse on BSC?',
    answers: ['Ethereum balances', 'Contract code'],
    correct: 1,
    explanation: 'Developers can often bring Ethereum smart contracts to BSC with only small changes.',
    ...smartChain,
  },
  {
    id: 'defi-new-l1',
    category: 'DeFi & Fundamentals',
    prompt: 'How does New L1 fit alongside BSC?',
    answers: ['Complements it', 'Replaces it'],
    correct: 0,
    explanation:
      'BSC remains a general-purpose network while New L1 focuses on workloads that need fast execution.',
    ...newL1,
  },
]
