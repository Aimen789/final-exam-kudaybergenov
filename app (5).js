// Paste your Supabase values here (only the publishable / anon key!)
const SUPABASE_URL = "https://veyxpwroeeojdskozthm.supabase.co";
const SUPABASE_KEY = "sb_publishable_SLpvjWlWfGzYcfurphIJoQ_SBfZC_8M";

const DEMO = !SUPABASE_URL || !SUPABASE_KEY;
const el = (id) => document.getElementById(id);
let tickets = [];
let memory = [];

// ---------- Data ----------
async function request(path, options = {}) {
  const headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };
  if (SUPABASE_KEY.startsWith("eyJ")) headers.Authorization = "Bearer " + SUPABASE_KEY;
  const response = await fetch(SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" + path, { ...options, headers });
  if (!response.ok) throw new Error("Database error " + response.status);
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function readDemo() {
  try { return JSON.parse(localStorage.getItem("kezek")) || memory; }
  catch { return memory; }
}

function writeDemo(data) {
  memory = data;
  try { localStorage.setItem("kezek", JSON.stringify(data)); } catch {}
}

// Only today's tickets, so numbers start from 1 every day
async function getTickets() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (DEMO) return readDemo().filter((t) => new Date(t.created_at) >= today);
  return request("tickets?select=*&created_at=gte." + today.toISOString());
}

async function addTicket(ticket) {
  if (DEMO) {
    const row = { ...ticket, id: Date.now(), created_at: new Date().toISOString() };
    return writeDemo([...readDemo(), row]);
  }
  await request("tickets", { method: "POST", body: JSON.stringify(ticket) });
}

async function markServed(id) {
  if (DEMO) {
    return writeDemo(readDemo().map((t) => (t.id === id ? { ...t, status: "Served" } : t)));
  }
  await request("tickets?id=eq." + id, { method: "PATCH", body: JSON.stringify({ status: "Served" }) });
}

// ---------- Page ----------
function showMessage(text, type) {
  el("message").textContent = text;
  el("message").className = type;
}

function render() {
  const queue = waitingQueue(tickets);
  const current = queue[0];

  el("banner").hidden = !isLongQueue(tickets);
  el("now").textContent = current ? current.number : "–";
  el("nowName").textContent = current ? current.name + ", " + current.service : "Nobody is waiting";
  el("served").hidden = !current;
  el("state").textContent = queue.length ? queue.length + " waiting" : "The queue is empty.";
  el("state").className = "";

  el("list").replaceChildren(...queue.map((t, index) => {
    const item = document.createElement("li");
    const who = document.createElement("span");
    who.textContent = "№" + t.number + " " + t.name + ", " + t.service + " ";
    if (t.priority) {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = "Priority";
      who.append(tag);
    }
    const wait = document.createElement("strong");
    wait.textContent = waitMinutes(index) + " min";
    item.append(who, wait);
    return item;
  }));
}

async function load() {
  try {
    tickets = await getTickets();
    render();
  } catch (error) {
    el("state").textContent = "Could not load the queue. " + error.message;
    el("state").className = "error";
    el("nowName").textContent = "No connection";
  }
}

el("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = el("name").value.trim();
  const service = el("service").value;
  const problem = validateTicket(name, service);
  if (problem) return showMessage(problem, "error");

  el("take").disabled = true;
  showMessage("Saving...", "");
  try {
    const number = nextNumber(await getTickets());
    await addTicket({ name, service, number, priority: el("priority").checked, status: "Waiting" });
    await load();
    const before = waitingQueue(tickets).findIndex((t) => t.number === number);
    showMessage("Your number is " + number + ". Wait about " + waitMinutes(before) + " min.", "success");
    el("form").reset();
  } catch (error) {
    showMessage("Not saved. " + error.message, "error");
  }
  el("take").disabled = false;
});

el("served").addEventListener("click", async () => {
  const current = waitingQueue(tickets)[0];
  if (!current) return;
  el("served").disabled = true;
  try {
    await markServed(current.id);
    await load();
  } catch (error) {
    showMessage("Not updated. " + error.message, "error");
  }
  el("served").disabled = false;
});

el("mode").hidden = !DEMO;
load();
setInterval(load, 10000);
