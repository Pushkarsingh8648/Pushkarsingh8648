const API_BASE = "https://www.1secmail.com/api/v1/";
const DOMAINS = ["1secmail.com", "1secmail.org", "1secmail.net"];
const AUTO_RESET_SECONDS = 600;

const tempEmailInput = document.getElementById("tempEmail");
const copyBtn = document.getElementById("copyBtn");
const resetBtn = document.getElementById("resetBtn");
const refreshBtn = document.getElementById("refreshBtn");
const countdownLabel = document.getElementById("countdown");
const inboxList = document.getElementById("inboxList");
const emptyState = document.getElementById("emptyState");
const messageViewer = document.getElementById("messageViewer");
const messageSubject = document.getElementById("messageSubject");
const messageFrom = document.getElementById("messageFrom");
const messageBody = document.getElementById("messageBody");

let mailbox = null;
let timeLeft = AUTO_RESET_SECONDS;
let resetTimer = null;
let inboxTimer = null;

function randomName(length = 10) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function createMailbox() {
  const login = randomName();
  const domain = DOMAINS[Math.floor(Math.random() * DOMAINS.length)];
  mailbox = { login, domain };
  tempEmailInput.value = `${login}@${domain}`;
}

function formatTimer(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

async function fetchInbox() {
  if (!mailbox) return;

  const url = `${API_BASE}?action=getMessages&login=${mailbox.login}&domain=${mailbox.domain}`;
  const response = await fetch(url);
  const messages = await response.json();

  inboxList.innerHTML = "";

  if (!Array.isArray(messages) || messages.length === 0) {
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  messages.forEach((mail) => {
    const item = document.createElement("li");
    item.className = "inbox-item";
    item.innerHTML = `
      <div>
        <strong>${mail.subject || "(No subject)"}</strong>
        <div>From: ${mail.from}</div>
      </div>
    `;

    const openBtn = document.createElement("button");
    openBtn.textContent = "Open";
    openBtn.addEventListener("click", () => openMessage(mail.id));
    item.appendChild(openBtn);
    inboxList.appendChild(item);
  });
}

async function openMessage(id) {
  const url = `${API_BASE}?action=readMessage&login=${mailbox.login}&domain=${mailbox.domain}&id=${id}`;
  const response = await fetch(url);
  const mail = await response.json();

  messageSubject.textContent = mail.subject || "(No subject)";
  messageFrom.textContent = `From: ${mail.from}`;
  messageBody.textContent = mail.textBody || mail.htmlBody?.replace(/<[^>]*>/g, "") || "(No readable body)";
  messageViewer.classList.remove("hidden");
}

function startResetCountdown() {
  clearInterval(resetTimer);
  timeLeft = AUTO_RESET_SECONDS;
  countdownLabel.textContent = `Resets in ${formatTimer(timeLeft)}`;

  resetTimer = setInterval(() => {
    timeLeft -= 1;
    countdownLabel.textContent = `Resets in ${formatTimer(timeLeft)}`;
    if (timeLeft <= 0) {
      resetMailbox();
    }
  }, 1000);
}

async function resetMailbox() {
  createMailbox();
  messageViewer.classList.add("hidden");
  await fetchInbox();
  startResetCountdown();
}

async function init() {
  await resetMailbox();

  clearInterval(inboxTimer);
  inboxTimer = setInterval(fetchInbox, 15000);
}

copyBtn.addEventListener("click", async () => {
  await navigator.clipboard.writeText(tempEmailInput.value);
  copyBtn.textContent = "Copied";
  setTimeout(() => {
    copyBtn.textContent = "Copy";
  }, 1200);
});

resetBtn.addEventListener("click", resetMailbox);
refreshBtn.addEventListener("click", fetchInbox);

init();
