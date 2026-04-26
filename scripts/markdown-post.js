function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function applyInlineMarkdown(text) {
  const escaped = escapeHtml(text);

  return escaped
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

function parseFrontMatter(markdown) {
  if (!markdown.startsWith("---\n")) {
    return { meta: {}, body: markdown };
  }

  const end = markdown.indexOf("\n---\n", 4);
  if (end === -1) {
    return { meta: {}, body: markdown };
  }

  const rawMeta = markdown.slice(4, end).trim();
  const body = markdown.slice(end + 5).trim();
  const meta = {};

  for (const line of rawMeta.split("\n")) {
    const separator = line.indexOf(":");
    if (separator === -1) {
      continue;
    }

    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    meta[key] = value;
  }

  return { meta, body };
}

function renderMarkdown(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  let paragraph = [];
  let listType = null;
  let listItems = [];
  let codeFence = false;
  let codeLines = [];
  let blockquote = [];

  function flushParagraph() {
    if (!paragraph.length) {
      return;
    }

    html.push(`<p>${applyInlineMarkdown(paragraph.join(" "))}</p>`);
    paragraph = [];
  }

  function flushList() {
    if (!listType || !listItems.length) {
      return;
    }

    const items = listItems
      .map((item) => `<li>${applyInlineMarkdown(item)}</li>`)
      .join("");
    html.push(`<${listType}>${items}</${listType}>`);
    listType = null;
    listItems = [];
  }

  function flushCode() {
    if (!codeFence) {
      return;
    }

    html.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
    codeFence = false;
    codeLines = [];
  }

  function flushBlockquote() {
    if (!blockquote.length) {
      return;
    }

    html.push(`<blockquote>${applyInlineMarkdown(blockquote.join(" "))}</blockquote>`);
    blockquote = [];
  }

  for (const line of lines) {
    if (line.startsWith("```")) {
      flushParagraph();
      flushList();
      flushBlockquote();

      if (codeFence) {
        flushCode();
      } else {
        codeFence = true;
      }
      continue;
    }

    if (codeFence) {
      codeLines.push(line);
      continue;
    }

    if (!line.trim()) {
      flushParagraph();
      flushList();
      flushBlockquote();
      continue;
    }

    if (line.startsWith("> ")) {
      flushParagraph();
      flushList();
      blockquote.push(line.slice(2).trim());
      continue;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      flushParagraph();
      flushBlockquote();
      if (listType && listType !== "ol") {
        flushList();
      }
      listType = "ol";
      listItems.push(orderedMatch[1].trim());
      continue;
    }

    const unorderedMatch = line.match(/^[-*]\s+(.*)$/);
    if (unorderedMatch) {
      flushParagraph();
      flushBlockquote();
      if (listType && listType !== "ul") {
        flushList();
      }
      listType = "ul";
      listItems.push(unorderedMatch[1].trim());
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      flushBlockquote();
      const level = headingMatch[1].length;
      html.push(`<h${level + 1}>${applyInlineMarkdown(headingMatch[2].trim())}</h${level + 1}>`);
      continue;
    }

    flushList();
    flushBlockquote();
    paragraph.push(line.trim());
  }

  flushParagraph();
  flushList();
  flushBlockquote();
  flushCode();

  return html.join("\n");
}

async function main() {
  const article = document.querySelector("[data-markdown]");
  if (!article) {
    return;
  }

  const response = await fetch(article.dataset.markdown);
  if (!response.ok) {
    throw new Error(`Failed to load markdown: ${response.status}`);
  }

  const source = await response.text();
  const { meta, body } = parseFrontMatter(source);
  const kicker = article.querySelector(".post-kicker");
  const title = article.querySelector(".post-title");
  const date = article.querySelector(".post-date");
  const container = article.querySelector(".post-body");

  document.title = meta.title || document.title;
  kicker.textContent = meta.kicker || "Post";
  title.textContent = meta.title || "Untitled post";
  date.textContent = meta.date || "";
  container.innerHTML = renderMarkdown(body);
}

main().catch((error) => {
  const article = document.querySelector("[data-markdown]");
  if (!article) {
    return;
  }

  const kicker = article.querySelector(".post-kicker");
  const title = article.querySelector(".post-title");
  const container = article.querySelector(".post-body");

  kicker.textContent = "Error";
  title.textContent = "Unable to load post";
  container.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
});
