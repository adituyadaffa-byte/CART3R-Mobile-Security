
"use strict";

const $ = id => document.getElementById(id);

function audit() {
  const result = $("result");
  if (!result) return;

  result.textContent =
    "AUDIT COMPLETE\n" +
    "Periksa update Android, kunci layar, dan izin aplikasi secara manual.";
}

function scanSecurity() {
  const checks = document.querySelectorAll(".security-check");
  const passed = [...checks].filter(item => item.checked).length;
  const result = $("scanResult");

  if (!result) return;

  result.textContent =
    "SECURITY SCAN COMPLETE\n" +
    "CHECKS PASSED: " + passed + "/" + checks.length +
    "\nSTATUS: " +
    (passed === checks.length ? "ALL CHECKS PASSED" : "REVIEW REQUIRED") +
    "\nCatatan: Checklist lokal, bukan pemindaian Android.";
}

function checkNetwork() {
  const status = $("networkStatus");
  const info = $("connectionInfo");

  if (status) {
    status.textContent = navigator.onLine
      ? "NETWORK: ONLINE"
      : "NETWORK: OFFLINE";
  }

  if (info) {
    const connection = navigator.connection;

    info.textContent = connection
      ? "TYPE: " + (connection.type || "UNKNOWN") +
        "\nEFFECTIVE TYPE: " + (connection.effectiveType || "UNKNOWN")
      : "Detail jaringan tidak tersedia.";
  }
}

function resetSettings() {
  const toggle = $("themeToggle");

  if (toggle) toggle.checked = false;

  document.body.classList.remove("light-theme");
  localStorage.setItem("cart3r-theme", "dark");

  const result = $("settingsResult");
  if (result) result.textContent = "SETTINGS RESET COMPLETE";
}

function setupSettings() {
  const toggle = $("themeToggle");
  if (!toggle) return;

  toggle.checked = localStorage.getItem("cart3r-theme") === "light";

  document.body.classList.toggle("light-theme", toggle.checked);

  toggle.addEventListener("change", () => {
    const light = toggle.checked;

    document.body.classList.toggle("light-theme", light);

    localStorage.setItem(
      "cart3r-theme",
      light ? "light" : "dark"
    );

    const result = $("settingsResult");
    if (result) {
      result.textContent = light
        ? "LIGHT THEME ACTIVE"
        : "DARK THEME ACTIVE";
    }
  });
}

function updateClock() {
  const clock = $("clock");
  if (clock) clock.textContent = new Date().toLocaleString("id-ID");
}

function generate() {
  const output = $("password");
  if (!output || !crypto.getRandomValues) return;

  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";

  const bytes = new Uint32Array(24);
  crypto.getRandomValues(bytes);

  let password = "";

  for (const byte of bytes) {
    password += chars[byte % chars.length];
  }

  output.textContent = password;
}

function runCommand() {
  const input = $("command");
  const output = $("output");

  if (!input || !output) return;

  const cmd = input.value.trim().toLowerCase();

  const commands = {
    "/help": "COMMAND LIST:\n/help\n/status\n/audit\n/password\n/guide\n/network\n/device\n/version\n/clear",
    "/status": "CART3R SECURITY: ONLINE\nSYSTEM: READY",
    "/audit": "LOCAL AUDIT ACTIVE. Manual checks recommended.",
    "/password": "Use GENERATE PASSWORD button.",
    "/guide": "1. Update Android.\n2. Enable screen lock.\n3. Review app permissions.\n4. Avoid unknown APKs.",
    "/network": navigator.onLine ? "NETWORK: ONLINE" : "NETWORK: OFFLINE",
    "/device": "BROWSER: " + navigator.userAgent,
    "/version": "CART3R MOBILE SECURITY v2.0.0",
    "/clear": ""
  };

  output.textContent = Object.hasOwn(commands, cmd)
    ? commands[cmd]
    : "UNKNOWN COMMAND. Type /help";

  input.value = "";
}

function initialize() {
  setupSettings();
  updateClock();
  checkNetwork();

  setInterval(updateClock, 1000);

  window.addEventListener("online", checkNetwork);
  window.addEventListener("offline", checkNetwork);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js")
        .catch(error => console.error("SW:", error));
    });
  }
}

initialize();

