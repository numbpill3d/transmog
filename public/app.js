const $ = (s) => document.querySelector(s);
const out = $("#results"),
  input = $("input"),
  dialog = $("dialog");
$("#help").onclick = () => dialog.showModal();
$("#close").onclick = () => dialog.close();
let request = 0,
  selection = 0,
  examples = {};
async function json(path) {
  const res = await fetch(path);
  if (!res.ok) throw Error();
  return res.json();
}
json("examples.json").then((data) => {
  examples = data;
  for (const [site, list] of Object.entries(data)) {
    const card = document.createElement("button");
    const stamp = list[site === "google.com" ? 1 : 0][0][0];
    card.className = "card";
    card.innerHTML = `<div><div class=window><img alt="" src="${stamp}.webp"></div></div>
  <div class=row><div>${site}<small>2010 – ${list.at(-1)[0][0].slice(0, 4)}</small></div><span>→</span></div>`;
    card.onclick = () => explore(site, list);
    $(".cards").append(card);
  }
});
input.oninput = () => input.setCustomValidity("");
$("form").onsubmit = (e) => {
  e.preventDefault();
  const raw = input.value.trim();
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
    const host = url.hostname.replace(/^www\./, "");
    if (!/^([a-z0-9][a-z0-9-]{0,62}\.)+[a-z]{2,63}$/.test(host) || url.username)
      throw Error();
    explore(host);
  } catch {
    input.setCustomValidity("Enter a domain like apple.com");
    input.reportValidity();
  }
};
async function explore(site, saved) {
  const id = ++request;
  input.value = site;
  out.innerHTML = `<h2>${site}</h2><div id=status>Searching Arquivo.pt for captures…</div><div class=years></div><div id=view></div>`;
  out.scrollIntoView({ behavior: "smooth" });
  const status = $("#status");
  let rows, errors;
  if (saved) rows = saved.map((item) => item[0]);
  else {
    try {
      ({ rows, errors } = await json("/history?site=" + site));
    } catch {
      errors = 11;
      rows = [];
    }
  }
  if (id !== request) return;
  if (!rows.length) {
    status.innerHTML =
      (errors
        ? "Archive search incomplete. Try again later."
        : "No homepage captures found in this sample.") +
      ` <a href="https://web.archive.org/web/*/${site}" target="_blank" rel="noopener">Check Wayback Machine →</a>`;
    if (examples[site]) {
      const button = document.createElement("button");
      button.textContent = "Open saved timeline";
      button.onclick = () => explore(site, examples[site]);
      status.append(button);
    }
    return;
  }
  status.innerHTML = `<small>${rows.length} ${saved ? "saved" : "sampled"} captures · Arquivo.pt ${errors ? "· Some date ranges unavailable" : ""}</small><br>`;
  const buttons = rows.map(([stamp], i) => {
    const btn = document.createElement("button");
    btn.textContent = stamp.slice(0, 4);
    btn.onclick = () => {
      buttons.forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-pressed", b === btn);
      });
      show(i);
    };
    $(".years").append(btn);
    return btn;
  });
  function details(i) {
    if (i < 0) return null;
    const [stamp, base] = rows[i];
    return (
      saved?.[i][1] ||
      json("/inspect?" + new URLSearchParams({ stamp, base })).catch(() => null)
    );
  }
  async function show(i) {
    const serial = ++selection;
    const [stamp, base] = rows[i];
    const archive = "https://arquivo.pt/";
    const shot = saved
      ? stamp + ".webp"
      : archive +
        "screenshot?url=" +
        encodeURIComponent(archive + "noFrame/replay/" + stamp + "/" + base);
    const date = stamp.slice(0, 8).replace(/(....)(..)(..)/, "$1-$2-$3");
    $("#view").innerHTML =
      `<div class=panel><article><div class=row>${date} <a target="_blank" rel="noopener" href="${archive}wayback/${stamp}/${base}">Open archive →</a></div><a target="_blank" rel="noopener" href="${shot}"><img alt="Loading screenshot…"></a></article><aside>Reading archived HTML…</aside></div>`;
    const img = $("article img");
    img.onerror = () =>
      img.replaceWith("Screenshot unavailable. Try the archive link.");
    img.onload = () => (img.alt = site + " on " + date);
    img.src = shot;
    const [page, prev] = await Promise.all([details(i), details(i - 1)]);
    if (serial !== selection || id !== request) return;
    const info = $("aside");
    if (!page) {
      info.textContent = "Archived HTML unavailable for this date.";
      return;
    }
    info.replaceChildren();
    function add(tag, text) {
      const el = document.createElement(tag);
      el.textContent = text;
      info.append(el);
      return el;
    }
    add(
      "small",
      prev
        ? "Compared with " + rows[i - 1][0].slice(0, 4)
        : i
          ? "Previous HTML unavailable"
          : "First sampled capture",
    );
    add("h3", "Branding");
    add("p", page.title || "No page title");
    if (prev && prev.title !== page.title)
      add("small", "Previously " + prev.title);
    for (const color of page.colors) {
      const chip = add("u", "");
      chip.style.backgroundColor = color;
      chip.title = color;
    }
    add("h3", "Technology clues");
    add("p", page.tech.join(" · ") || "None detected");
    if (prev) {
      const diff = (a, b) => a.filter((v) => !b.includes(v));
      for (const [label, items] of [
        ["New", diff(page.tech, prev.tech)],
        ["No longer detected", diff(prev.tech, page.tech)],
      ])
        if (items.length) add("small", label + " · " + items.join(", "));
      const lost = diff(prev.pages, page.pages);
      add("h3", "Lost pages · " + lost.length);
      add("small", "Links missing from this homepage. Deletion unconfirmed.");
      const list = add("div", "");
      for (const path of lost) {
        const a = document.createElement("a");
        a.href =
          archive +
          "wayback/" +
          rows[i - 1][0] +
          "/" +
          rows[i - 1][1].slice(0, -1) +
          path;
        a.textContent = path;
        a.target = "_blank";
        a.rel = "noopener";
        list.append(a, document.createElement("br"));
      }
    } else {
      add("h3", "Lost pages");
      add("small", "Two readable captures needed.");
    }
    add("h3", "Related sites");
    const links = add(
      "div",
      page.related.length ? "" : "No external domains found",
    );
    for (const host of page.related) {
      const b = document.createElement("button");
      b.textContent = host + " →";
      b.onclick = () => explore(host);
      links.append(b);
    }
  }
  buttons[Math.min(1, rows.length - 1)].click();
}
