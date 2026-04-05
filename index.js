require("dotenv").config({ override: true });
const express = require("express");
const axios = require("axios");
const cors = require("cors");
const path = require("path");

const app = express();
const port = process.env.PORT || 3000;
const ETHERSCAN_API_KEY = process.env.ETHERSCAN_API_KEY;
const ETHERSCAN_CHAIN_ID = process.env.ETHERSCAN_CHAIN_ID || "1";
const ETHERSCAN_PROXY_URL = "https://api.etherscan.io/v2/api";

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

async function callEtherscanProxy(action, extraParams = {}) {
  if (!ETHERSCAN_API_KEY) {
    throw new Error("Missing ETHERSCAN_API_KEY in environment");
  }

  const response = await axios.get(ETHERSCAN_PROXY_URL, {
    params: {
      chainid: ETHERSCAN_CHAIN_ID,
      module: "proxy",
      action,
      apikey: ETHERSCAN_API_KEY
      ,
      ...extraParams
    },
    timeout: 15000
  });

  const apiData = response?.data || {};

  // Proxy API can return explicit JSON-RPC style errors.
  if (apiData?.error?.message) {
    throw new Error(`Etherscan error: ${apiData.error.message}`);
  }

  // Some failures return status/message/result in a REST-like envelope.
  if (apiData?.status === "0" && typeof apiData?.result === "string") {
    throw new Error(`Etherscan error: ${apiData.result}`);
  }

  return apiData?.result;
}

// Fetch transaction and receipt by hash using Etherscan proxy API.
async function getTransactionWithReceipt(txHash) {
  const tx = await callEtherscanProxy("eth_getTransactionByHash", { txhash: txHash });
  if (!tx || typeof tx !== "object") {
    throw new Error("Transaction not found or API response was empty");
  }

  const receipt = await callEtherscanProxy("eth_getTransactionReceipt", { txhash: txHash });

  return { tx, receipt: receipt && typeof receipt === "object" ? receipt : null };
}

function hexToBigInt(value) {
  if (!value || value === "0x") {
    return 0n;
  }
  return BigInt(value);
}

// Convert wei (string) to ETH number by dividing by 1e18.
function weiToEth(wei) {
  const weiValue = typeof wei === "string" && wei.startsWith("0x") ? Number(hexToBigInt(wei)) : Number(wei || 0);
  return weiValue / 1e18;
}

// Shorten address for readability.
function short(addr) {
  if (!addr || addr.length < 10) {
    return addr || "unknown";
  }
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

function formatEthFromWei(wei, maxFractionDigits = 6) {
  const value = hexToBigInt(wei);
  const base = 1000000000000000000n;
  const whole = value / base;
  const fraction = value % base;

  if (fraction === 0n) {
    return whole.toString();
  }

  const padded = fraction.toString().padStart(18, "0");
  const trimmed = padded.slice(0, maxFractionDigits).replace(/0+$/, "");
  return trimmed ? `${whole.toString()}.${trimmed}` : whole.toString();
}

function formatHexInt(hex) {
  if (!hex) {
    return null;
  }
  return hexToBigInt(hex).toString();
}

function formatBlockTime(hexTimestamp) {
  if (!hexTimestamp) {
    return null;
  }

  const seconds = Number(hexToBigInt(hexTimestamp));
  if (!Number.isFinite(seconds)) {
    return null;
  }

  return new Date(seconds * 1000).toISOString();
}

function getStatusLabel(receipt) {
  if (!receipt || !receipt.status) {
    return "pending";
  }
  if (receipt.status === "0x1") {
    return "success";
  }
  if (receipt.status === "0x0") {
    return "failed";
  }
  return "unknown";
}

// Translate transaction object into plain-English summary.
function translateTx(tx, receipt) {
  const from = short(tx.from);
  const to = tx.to ? short(tx.to) : "contract creation";
  const ethValueWei = tx.value || "0x0";
  const hasValue = hexToBigInt(ethValueWei) > 0n;
  const hasInput = !!tx.input && tx.input !== "0x";
  const typeLabel = tx.type === "0x2" ? "(EIP-1559)" : tx.type === "0x0" ? "(legacy)" : "";
  const statusLabel = getStatusLabel(receipt);
  const gasUsed = receipt?.gasUsed;
  const effectiveGasPrice = receipt?.effectiveGasPrice || tx?.gasPrice || tx?.maxFeePerGas;
  const blockNumber = formatHexInt(tx.blockNumber);
  const blockTime = formatBlockTime(tx.blockTimestamp);

  const parts = [];
  if (hasValue) {
    parts.push(`You sent ${formatEthFromWei(ethValueWei)} ETH from ${from} to ${to}`);
  } else {
    parts.push(`You submitted a transaction from ${from} to ${to} with 0 ETH transfer`);
  }

  if (hasInput) {
    parts.push("and interacted with a smart contract");
  }

  if (typeLabel) {
    parts.push(typeLabel);
  }

  parts.push(`Status: ${statusLabel}`);

  if (gasUsed) {
    parts.push(`Gas used: ${formatHexInt(gasUsed)}`);
  }

  if (gasUsed && effectiveGasPrice) {
    const feeWei = (hexToBigInt(gasUsed) * hexToBigInt(effectiveGasPrice)).toString();
    parts.push(`Estimated fee: ${formatEthFromWei(feeWei, 8)} ETH`);
  }

  if (blockNumber) {
    parts.push(`Block: ${blockNumber}`);
  }

  if (blockTime) {
    parts.push(`Time: ${blockTime}`);
  }

  return `${parts.join(" ")}.`;
}

app.get("/api", (_req, res) => {
  res.json({
    message: "tx-translator is running",
    status: "ok"
  });
});

app.get("/health", (_req, res) => {
  res.json({ status: "healthy" });
});

app.get("/tx/:hash", async (req, res) => {
  try {
    const txHash = String(req.params.hash || "").trim();
    if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
      return res.status(400).json({ error: "Invalid transaction hash format" });
    }

    const { tx, receipt } = await getTransactionWithReceipt(txHash);
    const summary = translateTx(tx, receipt);
    return res.json({ summary, tx, receipt });
  } catch (error) {
    return res.status(500).json({
      error: "Failed to fetch or translate transaction",
      details: error.message
    });
  }
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
