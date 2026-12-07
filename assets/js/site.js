(() => {
  "use strict";

  const contactToggle = document.getElementById("contact-toggle");
  const contactMenu = document.getElementById("contact-menu");

  if (contactToggle && contactMenu) {
    const closeContact = () => {
      contactMenu.hidden = true;
      contactToggle.setAttribute("aria-expanded", "false");
    };

    contactToggle.addEventListener("click", (event) => {
      event.stopPropagation();
      const willOpen = contactMenu.hidden;
      contactMenu.hidden = !willOpen;
      contactToggle.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) {
        const first = contactMenu.querySelector("a");
        // Focus the first item for keyboard users only; a mouse click
        // should not leave a focus ring on the menu.
        if (first && event.detail === 0) first.focus({ preventScroll: true });
      }
    });

    document.addEventListener("click", (event) => {
      if (!contactMenu.hidden && !event.target.closest(".nav-contact")) {
        closeContact();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !contactMenu.hidden) {
        closeContact();
        contactToggle.focus({ preventScroll: true });
      }
    });
  }

  const article = document.getElementById("article-content");

  if (article) {
    /* Build the table of contents from the article headings. */
    const tocList = document.getElementById("toc-list");
    const sidebar = document.querySelector(".article-sidebar");
    const layout = article.closest(".article-layout");
    const headings = Array.from(article.querySelectorAll("h2, h3"));

    const slugify = (value) =>
      value
        .toLowerCase()
        .trim()
        .replace(/<[^>]*>/g, "")
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-+|-+$/g, "");

    if (!headings.length) {
      if (sidebar) sidebar.remove();
      if (layout) layout.classList.add("article-layout-without-contents");
    } else {
      const links = [];

      headings.forEach((heading, index) => {
        if (!heading.id) {
          heading.id = slugify(heading.textContent) || `section-${index + 1}`;
        }

        const item = document.createElement("li");
        item.className = `toc-${heading.tagName.toLowerCase()}`;
        const link = document.createElement("a");
        link.href = `#${heading.id}`;
        link.textContent = heading.textContent.trim();
        item.appendChild(link);
        if (tocList) tocList.appendChild(item);
        links.push({ heading, link });
      });

      const details = document.querySelector(".article-sidebar details.toc");
      if (details) {
        details.open = window.matchMedia("(min-width: 1180px)").matches;
      }

      let activeLink = null;
      let ticking = false;

      const updateActive = () => {
        ticking = false;
        const marker = window.scrollY + Math.min(window.innerHeight * 0.22, 160);
        let current = null;

        for (const entry of links) {
          if (entry.heading.getBoundingClientRect().top + window.scrollY <= marker) {
            current = entry;
          } else {
            break;
          }
        }

        if (!current) current = links[0];
        if (current && current.link !== activeLink) {
          if (activeLink) activeLink.removeAttribute("aria-current");
          current.link.setAttribute("aria-current", "location");
          activeLink = current.link;
        }
      };

      window.addEventListener(
        "scroll",
        () => {
          if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(updateActive);
          }
        },
        { passive: true }
      );
      window.addEventListener("resize", updateActive, { passive: true });
      updateActive();
    }

    /* Turn Rouge output into the code-block toolbar used across the site. */
    const languageNames = {
      bash: "Shell",
      shell: "Shell",
      console: "Console",
      powershell: "PowerShell",
      ps1: "PowerShell",
      bat: "Batch",
      cmd: "Batch",
      js: "JavaScript",
      javascript: "JavaScript",
      ts: "TypeScript",
      typescript: "TypeScript",
      py: "Python",
      python: "Python",
      rb: "Ruby",
      ruby: "Ruby",
      go: "Go",
      java: "Java",
      php: "PHP",
      c: "C",
      cpp: "C++",
      "c++": "C++",
      cs: "C#",
      csharp: "C#",
      html: "HTML",
      xml: "XML",
      css: "CSS",
      scss: "SCSS",
      json: "JSON",
      yaml: "YAML",
      yml: "YAML",
      toml: "TOML",
      sql: "SQL",
      md: "Markdown",
      markdown: "Markdown",
      ini: "INI",
      dockerfile: "Dockerfile",
      docker: "Dockerfile",
      text: "Text",
      plaintext: "Text",
      none: "Code",
    };

    const codeBlocks = article.querySelectorAll(".highlighter-rouge");

    codeBlocks.forEach((block) => {
      const pre = block.querySelector("pre");
      const code = pre ? pre.querySelector("code") : null;
      if (!pre || !code) return;

      const languageClass = Array.from(block.classList)
        .concat(Array.from(code.classList))
        .find((name) => name.startsWith("language-"));
      const language = languageClass ? languageClass.slice("language-".length) : "code";
      const label = languageNames[language.toLowerCase()] || language.toUpperCase();

      const wrapper = document.createElement("div");
      wrapper.className = "code-block";

      const toolbar = document.createElement("div");
      toolbar.className = "code-toolbar";

      const caption = document.createElement("span");
      caption.textContent = label;

      const button = document.createElement("button");
      button.className = "copy-button";
      button.type = "button";
      button.textContent = "Copy";
      button.setAttribute("aria-label", "Copy code block");

      toolbar.append(caption, button);
      block.parentNode.insertBefore(wrapper, block);
      wrapper.append(toolbar, block);

      button.addEventListener("click", async () => {
        const text = code.innerText;
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
          } else {
            const area = document.createElement("textarea");
            area.value = text;
            area.setAttribute("readonly", "");
            area.style.position = "fixed";
            area.style.opacity = "0";
            document.body.appendChild(area);
            area.select();
            document.execCommand("copy");
            area.remove();
          }
          button.textContent = "Copied";
          window.setTimeout(() => {
            button.textContent = "Copy";
          }, 1600);
        } catch (error) {
          button.textContent = "Failed";
          window.setTimeout(() => {
            button.textContent = "Copy";
          }, 1600);
        }
      });
    });

    /* Wrap standalone images in figures with a caption and a full-size link. */
    article.querySelectorAll("img").forEach((img) => {
      img.loading = "lazy";
      img.decoding = "async";

      const paragraph = img.closest("p");
      if (
        paragraph &&
        paragraph.querySelectorAll("img").length === 1 &&
        paragraph.textContent.trim() === ""
      ) {
        const figure = document.createElement("figure");
        figure.className = "article-media";

        const link = document.createElement("a");
        link.href = img.src;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        paragraph.parentNode.insertBefore(figure, paragraph);
        link.appendChild(img);
        figure.appendChild(link);
        paragraph.remove();

        const captionText = img.title || img.alt;
        if (captionText) {
          const caption = document.createElement("figcaption");
          caption.textContent = captionText;
          figure.appendChild(caption);
        }
      }
    });

    /* Tables can be wider than the article column. */
    article.querySelectorAll("table").forEach((table) => {
      if (table.parentElement && table.parentElement.classList.contains("table-wrap")) return;
      const wrapper = document.createElement("div");
      wrapper.className = "table-wrap";
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });
  }
})();
