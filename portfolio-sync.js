/* GitHub portfolio sync — reads public data without secrets or tokens.
 * Changes to portfolio-status.json in each lab repository appear on the
 * next page load (subject to GitHub's public CDN/API cache).
 */
(() => {
  "use strict";
  const owner = "raphsac-blip";
  const projects = Object.freeze({
    nist: "nist-csf-2.0-grc-portfolio",
    iam: "active-directory-iam-lab",
    endpoint: "enterprise-edr-mdr-grc-lab",
    wazuh: "wazuh-siem-lab"
  });
  const nodes = Array.from(document.querySelectorAll("[data-github-project]"));
  if (!nodes.length) return;

  const create = (tag, cls, value) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value != null) el.textContent = String(value);
    return el;
  };
  const repoURL = repo => "https://github.com/" + owner + "/" + repo;
  const addLink = (container, href, label, cls = "") => {
    const a = create("a", cls, label);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    container.appendChild(a);
    return a;
  };
  const json = async url => {
    const response = await fetch(url, { mode: "cors", cache: "no-store" });
    if (!response.ok) throw new Error("GitHub status " + response.status);
    return response.json();
  };
  const dateLabel = stamp => {
    const t = new Date(stamp);
    return Number.isNaN(t.getTime()) ? null : t.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  };
  const cached = new Map();
  function loadProject(key, wantTree) {
    const repo = projects[key];
    const cacheKey = key + (wantTree ? ":details" : ":summary");
    if (!cached.has(cacheKey)) {
      const base = "https://api.github.com/repos/" + owner + "/" + repo;
      cached.set(cacheKey, Promise.allSettled([
        json("https://raw.githubusercontent.com/" + owner + "/" + repo + "/main/portfolio-status.json"),
        json(base + "/commits?per_page=1"),
        wantTree ? json(base + "/git/trees/main?recursive=1") : Promise.resolve(null)
      ]));
    }
    return cached.get(cacheKey);
  }
  function render(node, key, results) {
    const repo = projects[key];
    const detailed = node.dataset.view === "detail";
    const [statusRes, commitRes, treeRes] = results;
    node.replaceChildren();
    node.appendChild(create("div", "github-live-label", "GitHub project updates"));

    if (statusRes.status === "fulfilled" && statusRes.value && typeof statusRes.value === "object") {
      const status = statusRes.value;
      if (typeof status.status === "string") {
        node.appendChild(create("div", "github-live-status", "Status: " + status.status.slice(0, 90)));
      }
      if (typeof status.progress === "string") {
        node.appendChild(create("div", "github-live-progress", status.progress.slice(0, 230)));
      }
      if (detailed && Array.isArray(status.completed)) {
        const items = status.completed.filter(x => typeof x === "string").slice(0, 6);
        if (items.length) {
          node.appendChild(create("div", "github-live-subhead", "Verified milestones"));
          const ul = create("ul", "github-live-milestones");
          for (const item of items) ul.appendChild(create("li", "", item.slice(0, 300)));
          node.appendChild(ul);
        }
      }
      if (detailed && typeof status.note === "string") {
        node.appendChild(create("p", "github-live-note", status.note.slice(0, 350)));
      }
    } else {
      node.appendChild(create("p", "github-live-note", "Live progress is temporarily unavailable. Check the GitHub repository for current details."));
    }

    if (commitRes.status === "fulfilled" && Array.isArray(commitRes.value) && commitRes.value[0]) {
      const c = commitRes.value[0];
      const when = dateLabel(c.commit && (c.commit.committer?.date || c.commit.author?.date));
      const text = c.commit?.message?.split("\n")[0]?.slice(0, 115) || "Recent repository update";
      const box = create("div", "github-live-activity");
      box.appendChild(create("span", "github-live-muted", "Latest GitHub commit" + (when ? " · " + when : "") + ": "));
      if (typeof c.html_url === "string" && c.html_url.startsWith(repoURL(repo) + "/commit/")) {
        addLink(box, c.html_url, text, "github-live-link");
      } else {
        box.appendChild(create("span", "", text));
      }
      node.appendChild(box);
    } else {
      node.appendChild(create("p", "github-live-muted", "Recent commit information unavailable."));
    }

    if (detailed && treeRes.status === "fulfilled" && treeRes.value && Array.isArray(treeRes.value.tree)) {
      const paths = treeRes.value.tree
        .filter(t => t.type === "blob" && typeof t.path === "string" &&
          /\.(md|pdf)$/i.test(t.path) && !/(^|\/)README\.md$/i.test(t.path) &&
          !t.path.startsWith(".github/") && !t.path.includes(".."))
        .map(t => t.path).sort((a, b) => a.localeCompare(b))
        .slice(0, 8);
      if (paths.length) {
        node.appendChild(create("div", "github-live-subhead", "Repository documents (automatically detected)"));
        const list = create("ul", "github-live-docs");
        for (const path of paths) {
          const li = create("li");
          const safePath = path.split("/").map(encodeURIComponent).join("/");
          addLink(li, repoURL(repo) + "/blob/main/" + safePath, path, "github-live-link");
          list.appendChild(li);
        }
        node.appendChild(list);
      }
    }
    const footer = create("div", "github-live-footer");
    addLink(footer, repoURL(repo), "Browse all repository files ↗", "github-live-link");
    node.appendChild(footer);
  }
  for (const node of nodes) {
    const key = node.dataset.githubProject;
    if (!(key in projects)) continue;
    node.setAttribute("aria-live", "polite");
    node.textContent = "Loading current GitHub progress…";
    loadProject(key, node.dataset.view === "detail")
      .then(results => render(node, key, results))
      .catch(() => {
        node.replaceChildren(create("p", "github-live-note", "GitHub updates are temporarily unavailable."));
        addLink(node, repoURL(projects[key]), "View project on GitHub ↗", "github-live-link");
      });
  }
})();