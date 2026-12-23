function audit(){
 document.getElementById("result").textContent =
 "AUDIT SELESAI: Dashboard lokal aktif. Periksa update Android, kunci layar, dan izin aplikasi secara manual.";
}
function generate(){
 const chars="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
 let password="";
 const bytes=new Uint8Array(20);
 crypto.getRandomValues(bytes);
 for(let i=0;i<20;i++) password+=chars[bytes[i]%chars.length];
 document.getElementById("password").textContent=password;
}
function runCommand(){
 const input=document.getElementById("command");
 const output=document.getElementById("output");
 const cmd=input.value.trim().toLowerCase();
 const commands={
 "/help":"Commands: /help /status /audit /password /guide /clear",
 "/status":"CART3R SECURITY: READY",
 "/audit":"Local dashboard active. Manual security checks recommended.",
 "/password":"Use the GENERATE PASSWORD button.",
 "/guide":"1. Update Android. 2. Use screen lock. 3. Review app permissions. 4. Avoid unknown APKs.",
 "/clear":""
 };
 output.textContent=commands[cmd]??"Unknown command. Type /help";
 if(cmd==="/clear") output.textContent="TERMINAL CLEARED";
 input.value="";
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => console.log("SW:", error));
  });
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => console.log("SW:", error));
  });
}
