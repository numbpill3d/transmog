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
  const toolbar = document.createElement("div");
  toolbar.className = "toolbar";
  toolbar.innerHTML =
    "<label>Compare with <select></select></label><button>Download JSON ↓</button>";
  $("#view").before(toolbar);
  const baseline = toolbar.querySelector("select");
  const download = toolbar.querySelector("button");
  let current;
  const cache = new Map();
  function details(i) {
    if (i < 0) return null;
    if (saved) return saved[i][1];
    if (!cache.has(i)) {
      const [stamp, base] = rows[i];
      cache.set(
        i,
        json("/inspect?" + new URLSearchParams({ stamp, base })).catch(() => {
          cache.delete(i);
          return null;
        }),
      );
    }
    return cache.get(i);
  }

  function capture(index) {
    const [stamp, base] = rows[index];
    const root = "https://arquivo.pt/";
    const url = root + "wayback/" + stamp + "/" + base;
    const screenshot =
      root +
      "screenshot?url=" +
      encodeURIComponent(root + "noFrame/replay/" + stamp + "/" + base);
    return { stamp, base, url, screenshot };
  }

  function preview(item) {
    const article = document.createElement("article");
    const date = item.stamp.slice(0, 8).replace(/(....)(..)(..)/, "$1-$2-$3");
    article.innerHTML =
      '<div class="row"><strong></strong><a target="_blank" rel="noopener">Open archive →</a></div><a target="_blank" rel="noopener" class="shot"><img alt="Loading screenshot…"></a>';
    article.querySelector("strong").textContent = date;
    article.querySelector("a").href = item.url;
    const img = article.querySelector("img");
    img.onerror = () =>
      img.parentElement.replaceWith(
        "Screenshot unavailable. Try the archive link.",
      );
    img.onload = () => (img.alt = site + " on " + date);
    img.src = saved ? item.stamp + ".webp" : item.screenshot;
    img.parentElement.href = img.src;
    return article;
  }

  baseline.onchange = () => show(current, Number(baseline.value));
  async function show(i, before = i - 1) {
    const serial = ++selection;
    current = i;
    baseline.replaceChildren(new Option("Single capture", "-1"));
    for (let j = i - 1; j >= 0; j--)
      baseline.add(new Option(rows[j][0].slice(0, 4), j));
    baseline.value = before;
    baseline.disabled = i === 0;
    download.disabled = true;
    const earlier = before < 0 ? null : capture(before);
    const later = capture(i);
    $("#view").innerHTML =
      '<div class="panel"></div><aside>Reading archived HTML…</aside>';
    if (earlier) $(".panel").append(preview(earlier));
    $(".panel").append(preview(later));
    const [page, prev] = await Promise.all([details(i), details(before)]);
    if (serial !== selection || id !== request) return;

    const diff = (a, b) => a.filter((value) => !b.includes(value));
    const changes = {};
    if (page && prev) {
      for (const key of ["tech", "pages", "related", "colors"]) {
        changes[key] = {
          added: diff(page[key], prev[key]),
          missing: diff(prev[key], page[key]),
        };
      }
    }
    download.disabled = false;
    download.onclick = () => {
      const report = {
        domain: site,
        source: "Arquivo.pt",
        saved: Boolean(saved),
        timeline: rows.map((_, index) => capture(index)),
        earlier: earlier && { ...earlier, analysis: prev },
        later: { ...later, analysis: page },
        changes,
      };
      const link = document.createElement("a");
      link.download = site + "-" + later.stamp + ".json";
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(report, null, 2)], {
          type: "application/json",
        }),
      );
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
    const info = $("aside");
    if (!page) {
      info.textContent = "Archived HTML unavailable for this date.";
      return;
    }
    info.replaceChildren();
    function section(title) {
      const block = document.createElement("section");
      info.append(block);
      function add(tag, text) {
        const el = document.createElement(tag);
        el.textContent = text;
        block.append(el);
        return el;
      }
      add("h3", title);
      return add;
    }

    let add = section("Branding");
    for (const [item, result] of [
      [earlier, prev],
      [later, page],
    ]) {
      if (!result) continue;
      add("small", item.stamp.slice(0, 4));
      add("p", result.title || "No page title");
      for (const color of result.colors) {
        const chip = add("u", "");
        chip.style.backgroundColor = color;
        chip.title = color;
      }
    }
    add = section("Technology clues");
    add("p", page.tech.join(" · ") || "None detected");
    if (prev) {
      const { added, missing } = changes.tech;
      if (added.length) add("small", "New · " + added.join(", "));
      if (missing.length)
        add("small", "No longer detected · " + missing.join(", "));
      if (!added.length && !missing.length) add("small", "No changes detected");
    } else if (earlier) add("small", "Earlier HTML unavailable");

    if (prev) {
      for (const [label, paths, source] of [
        ["Lost pages", changes.pages.missing, earlier],
        ["New links", changes.pages.added, later],
      ]) {
        add = section(label + " · " + paths.length);
        add(
          "small",
          source === earlier
            ? "Missing links don’t prove deletion."
            : "Only in the later homepage sample.",
        );
        const list = add("div", "");
        for (const path of paths) {
          const a = document.createElement("a");
          a.href = source.url.slice(0, -1) + path;
          a.textContent = path;
          a.target = "_blank";
          a.rel = "noopener";
          list.append(a, document.createElement("br"));
        }
      }
    }
    add = section("Related sites");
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
