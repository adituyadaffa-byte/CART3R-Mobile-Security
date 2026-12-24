"use strict";

const $ = id => document.getElementById(id);
let vaultKey = null;
let networkEvents = 0;

function logActivity(message) {
  let logs = JSON.parse(localStorage.getItem("cart3r-logs") || "[]");
  logs.unshift({
    message,
    time: new Date().toLocaleString("id-ID")
  });
  logs = logs.slice(0, 50);
  localStorage.setItem("cart3r-logs", JSON.stringify(logs));
  renderLogs();
  refreshDashboard();
}

function renderLogs() {
  const logs = JSON.parse(localStorage.getItem("cart3r-logs") || "[]");
  if ($("logCount")) $("logCount").textContent = "TOTAL EVENTS: " + logs.length;
  if ($("dashboardLogs")) $("dashboardLogs").textContent = "ACTIVITY LOGS: " + logs.length;

  if ($("activityLogs")) {
    $("activityLogs").textContent = logs.length
      ? logs.map(item => "[" + item.time + "] " + item.message).join("\n")
      : "NO ACTIVITY YET";
  }
}

function refreshDashboard() {
  if ($("dashboardStatus")) $("dashboardStatus").textContent = "SYSTEM: OPERATIONAL";
  if ($("dashboardNetwork")) {
    $("dashboardNetwork").textContent =
      "NETWORK: " + (navigator.onLine ? "ONLINE" : "OFFLINE");
  }
  renderLogs();
}

function audit() {
  alert("AUDIT: Periksa update Android, kunci layar, dan izin aplikasi secara manual.");
  logActivity("Manual security audit");
}

function scanSecurity() {
  const checks = document.querySelectorAll(".security-check");
  const passed = [...checks].filter(item => item.checked).length;

  $("scanResult").textContent =
    "SECURITY SCAN COMPLETE\n" +
    "CHECKS PASSED: " + passed + "/" + checks.length +
    "\nSTATUS: " +
    (passed === checks.length ? "ALL CHECKS PASSED" : "REVIEW REQUIRED") +
    "\nCatatan: Checklist lokal, bukan pemindaian Android.";

  logActivity("Security checklist completed");
}

function checkNetwork() {
  const online = navigator.onLine;
  if ($("networkStatus")) {
    $("networkStatus").textContent = online ? "NETWORK: ONLINE" : "NETWORK: OFFLINE";
  }

  const connection = navigator.connection;
  if ($("connectionInfo")) {
    $("connectionInfo").textContent = connection
      ? "TYPE: " + (connection.type || "UNKNOWN") +
        "\nEFFECTIVE TYPE: " + (connection.effectiveType || "UNKNOWN")
      : "Detail jaringan tidak tersedia di browser.";
  }

  if ($("networkChanges")) {
    $("networkChanges").textContent = "NETWORK EVENTS: " + networkEvents;
  }

  refreshDashboard();
}

window.addEventListener("online", () => {
  networkEvents++;
  checkNetwork();
  logActivity("Network became online");
});

window.addEventListener("offline", () => {
  networkEvents++;
  checkNetwork();
  logActivity("Network became offline");
});

function generate() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = new Uint32Array(24);
  crypto.getRandomValues(bytes);

  let password = "";
  for (const byte of bytes) password += chars[byte % chars.length];

  $("password").textContent = password;
  logActivity("Password generated");
}

function runCommand() {
  const input = $("command");
  const output = $("output");
  const cmd = input.value.trim().toLowerCase();

  const commands = {
    "/help": "COMMAND LIST:\n/help\n/status\n/audit\n/password\n/network\n/version\n/clear",
    "/status": "CART3R SECURITY: ONLINE\nSYSTEM: READY",
    "/audit": "Manual Android security checks recommended.",
    "/password": "Use GENERATE PASSWORD button.",
    "/network": navigator.onLine ? "NETWORK: ONLINE" : "NETWORK: OFFLINE",
    "/version": "CART3R MOBILE SECURITY v3.0.0",
    "/clear": ""
  };

  output.textContent = Object.hasOwn(commands, cmd)
    ? commands[cmd]
    : "UNKNOWN COMMAND. Type /help";

  input.value = "";
  logActivity("Terminal command: " + cmd);
}

// PASSWORD VAULT - AES-GCM + PBKDF2

function bytesToBase64(bytes) {
  let binary = "";
  bytes.forEach(byte => binary += String.fromCharCode(byte));
  return btoa(binary);
}

function base64ToBytes(value) {
  return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}

async function deriveVaultKey(master, salt) {
  const encoder = new TextEncoder();

  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(master),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: 250000,
      hash: "SHA-256"
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function saveVault() {
  try {
    const master = $("vaultMaster").value;
    const name = $("vaultName").value.trim();
    const secret = $("vaultSecret").value;

    if (master.length < 12) {
      $("vaultResult").textContent = "MASTER PASSWORD MINIMUM 12 CHARACTERS";
      return;
    }

    if (!name || !secret) {
      $("vaultResult").textContent = "ENTER ACCOUNT NAME AND PASSWORD";
      return;
    }

    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveVaultKey(master, salt);

    const data = new TextEncoder().encode(JSON.stringify({ name, secret }));

    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      data
    );

    const record = {
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      data: bytesToBase64(new Uint8Array(encrypted))
    };

    const vault = JSON.parse(localStorage.getItem("cart3r-vault") || "[]");
    vault.push(record);
    localStorage.setItem("cart3r-vault", JSON.stringify(vault));

    vaultKey = key;
    $("vaultSecret").value = "";
    $("vaultResult").textContent = "ENTRY ENCRYPTED AND SAVED";
    logActivity("Encrypted vault entry saved");
  } catch (error) {
    $("vaultResult").textContent = "VAULT ERROR: " + error.message;
  }
}

async function loadVault() {
  const master = $("vaultMaster").value;

  if (master.length < 12) {
    $("vaultResult").textContent = "ENTER MASTER PASSWORD (12+ CHARACTERS)";
    return;
  }

  try {
    const vault = JSON.parse(localStorage.getItem("cart3r-vault") || "[]");

    if (!vault.length) {
      $("vaultResult").textContent = "VAULT EMPTY";
      return;
    }

    const entries = [];
    let failed = 0;

    for (const record of vault) {
      try {
        const key = await deriveVaultKey(master, base64ToBytes(record.salt));
        const decrypted = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: base64ToBytes(record.iv) },
          key,
          base64ToBytes(record.data)
        );

        entries.push(JSON.parse(new TextDecoder().decode(decrypted)));
      } catch (error) {
        failed++;
      }
    }

    if (!entries.length) {
      $("vaultEntries").textContent = "";
      $("vaultResult").textContent =
        "UNLOCK FAILED: NO ENTRIES MATCH THIS MASTER PASSWORD";
      return;
    }

    vaultKey = true;
    $("vaultEntries").textContent = entries
      .map(entry => entry.name + " : " + entry.secret)
      .join("\n");

    $("vaultResult").textContent =
      "VAULT UNLOCKED: " + entries.length +
      " ENTRY(IES) OPENED; " + failed + " SKIPPED";

    logActivity("Password vault unlocked");
  } catch (error) {
    $("vaultEntries").textContent = "";
    $("vaultResult").textContent = "VAULT ERROR: " + error.message;
  }
}

function lockVault() {
  vaultKey = null;
  $("vaultEntries").textContent = "";
  $("vaultMaster").value = "";
  $("vaultSecret").value = "";
  $("vaultResult").textContent = "VAULT LOCKED";
  logActivity("Password vault locked");
}

function clearLogs() {
  localStorage.removeItem("cart3r-logs");
  renderLogs();
  logActivity("Activity logs cleared");
}

function resetSettings() {
  $("themeToggle").checked = false;
  document.body.classList.remove("light-theme");
  localStorage.setItem("cart3r-theme", "dark");
  $("settingsResult").textContent = "SETTINGS RESET COMPLETE";
  logActivity("Settings reset");
}

function setupSettings() {
  const toggle = $("themeToggle");
  toggle.checked = localStorage.getItem("cart3r-theme") === "light";
  document.body.classList.toggle("light-theme", toggle.checked);

  toggle.addEventListener("change", () => {
    const light = toggle.checked;
    document.body.classList.toggle("light-theme", light);
    localStorage.setItem("cart3r-theme", light ? "light" : "dark");
    $("settingsResult").textContent = light ? "LIGHT THEME ACTIVE" : "DARK THEME ACTIVE";
    logActivity("Theme changed");
  });
}

function updateClock() {
  if ($("clock")) $("clock").textContent = new Date().toLocaleString("id-ID");
}

function initialize() {
  setupSettings();
  updateClock();
  checkNetwork();
  renderLogs();

  setInterval(updateClock, 1000);

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => console.error("SW:", error));
  }

  logActivity("CART3R v3.0 initialized");
}

initialize();
