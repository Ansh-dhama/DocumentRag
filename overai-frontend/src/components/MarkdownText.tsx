import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(<code key={key++}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(<em key={key++}>{token.slice(1, -1)}</em>);
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export const MarkdownText: React.FC<{ content: string }> = ({ content }) => {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="md-content">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const inner = segment.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '');
          return (
            <pre key={segIdx}>
              <code>{inner}</code>
            </pre>
          );
        }

        const lines = segment.split('\n');
        const blocks: React.ReactNode[] = [];
        let i = 0;

        while (i < lines.length) {
          const line = lines[i];
          if (!line.trim()) {
            i++;
            continue;
          }

          const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
          if (headingMatch) {
            const level = headingMatch[1].length;
            const text = headingMatch[2];
            const style = {
              fontSize: level === 1 ? '17px' : level === 2 ? '15.5px' : level === 3 ? '14.5px' : '14px',
              fontWeight: 700,
              marginTop: '6px',
            };
            blocks.push(
              <p key={`${segIdx}-h-${i}`} className="md-heading" style={style}>
                {renderInline(text)}
              </p>
            );
            i++;
            continue;
          }

          if (/^\s*[-*•]\s+/.test(line)) {
            const items: string[] = [];
            while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
              items.push(lines[i].replace(/^\s*[-*•]\s+/, ''));
              i++;
            }
            blocks.push(
              <ul key={`${segIdx}-ul-${i}`}>
                {items.map((item, idx) => (
                  <li key={idx}>{renderInline(item)}</li>
                ))}
              </ul>
            );
            continue;
          }

          if (/^\s*\d+\.\s+/.test(line)) {
            const items: string[] = [];
            while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
              items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
              i++;
            }
            blocks.push(
              <ol key={`${segIdx}-ol-${i}`}>
                {items.map((item, idx) => (
                  <li key={idx}>{renderInline(item)}</li>
                ))}
              </ol>
            );
            continue;
          }

          const paraLines: string[] = [];
          while (
            i < lines.length &&
            lines[i].trim() !== '' &&
            !/^(#{1,4})\s+/.test(lines[i]) &&
            !/^\s*[-*•]\s+/.test(lines[i]) &&
            !/^\s*\d+\.\s+/.test(lines[i])
          ) {
            paraLines.push(lines[i]);
            i++;
          }
          blocks.push(
            <p key={`${segIdx}-p-${i}`}>
              {paraLines.map((pl, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <br />}
                  {renderInline(pl)}
                </React.Fragment>
              ))}
            </p>
          );
        }

        return <React.Fragment key={segIdx}>{blocks}</React.Fragment>;
      })}
    </div>
  );
};
