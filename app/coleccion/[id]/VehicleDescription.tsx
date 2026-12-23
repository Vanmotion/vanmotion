function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**")
      ? <strong key={i}>{part.slice(2, -2)}</strong>
      : part
  );
}

export default function VehicleDescription({ text }: { text: string }) {
  const blocks: { kind: "text" | "list"; lines: string[] }[] = [];

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    const bullet = line.match(/^[-*•]\s+(.+)$/);
    const last = blocks[blocks.length - 1];

    if (bullet && last?.kind === "list") {
      last.lines.push(bullet[1]);
    } else {
      blocks.push({
        kind: bullet ? "list" : "text",
        lines: [bullet ? bullet[1] : line],
      });
    }
  }

  return (
    <div style={{ display: "grid", gap: "0.65em" }}>
      {blocks.map((block, index) =>
        block.kind === "list" ? (
          <ul key={index} style={{
            listStyle: "disc",
            paddingInlineStart: "1.25rem",
            lineHeight: 1.65,
          }}>
            {block.lines.map((line, i) =>
              <li key={i}>{inline(line)}</li>
            )}
          </ul>
        ) : (
          <p key={index}>{inline(block.lines[0])}</p>
        )
      )}
    </div>
  );
}
