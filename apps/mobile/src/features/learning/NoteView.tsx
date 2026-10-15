import { Fragment, type ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Text } from '@/ui/primitives';
import { parseDoc, type Node } from './noteContent';

function Inline({ nodes }: { nodes?: Node[] }) {
  const { colors } = useTheme();
  return (
    <>
      {(nodes ?? []).map((n, i) => {
        if (n.type === 'hardBreak') return <Fragment key={i}>{'\n'}</Fragment>;
        const marks = new Set((n.marks ?? []).map((m) => m.type));
        return (
          <Text
            key={i}
            style={{
              fontWeight: marks.has('bold') ? '700' : undefined,
              fontStyle: marks.has('italic') ? 'italic' : undefined,
              textDecorationLine: marks.has('strike') ? 'line-through' : undefined,
              fontFamily: marks.has('code') ? 'monospace' : undefined,
              backgroundColor: marks.has('code') ? colors.muted : undefined,
            }}
          >
            {n.text}
          </Text>
        );
      })}
    </>
  );
}

function Block({ node, depth = 0 }: { node: Node; depth?: number }): ReactNode {
  const { colors } = useTheme();
  switch (node.type) {
    case 'heading': {
      const level = Number(node.attrs?.level ?? 1);
      return (
        <Text variant={level === 1 ? 'heading' : 'title'} accessibilityRole="header" style={{ marginTop: space.sm }}>
          <Inline nodes={node.content} />
        </Text>
      );
    }
    case 'paragraph':
      return (
        <Text selectable>
          <Inline nodes={node.content} />
        </Text>
      );
    case 'bulletList':
    case 'orderedList':
      return (
        <View style={{ gap: 4, paddingLeft: depth * 14 }}>
          {(node.content ?? []).map((li, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
              <Text tone="muted">{node.type === 'bulletList' ? '•' : `${i + 1}.`}</Text>
              <View style={{ flex: 1, gap: 4 }}>
                {(li.content ?? []).map((c, j) => (
                  <Block key={j} node={c} depth={depth + 1} />
                ))}
              </View>
            </View>
          ))}
        </View>
      );
    case 'blockquote':
      return (
        <View style={{ borderLeftWidth: 3, borderLeftColor: colors.primary, paddingLeft: space.md, gap: 4 }}>
          {(node.content ?? []).map((c, i) => (
            <Block key={i} node={c} depth={depth} />
          ))}
        </View>
      );
    case 'codeBlock':
      return (
        <View style={{ backgroundColor: colors.muted, borderRadius: radius.sm, padding: space.md }}>
          <Text selectable style={{ fontFamily: 'monospace' }} variant="small">
            {(node.content ?? []).map((c) => c.text).join('')}
          </Text>
        </View>
      );
    case 'horizontalRule':
      return <View style={{ height: 1, backgroundColor: colors.border, marginVertical: space.sm }} />;
    default:
      return null;
  }
}

/** Read-only native rendering of a TipTap note (falls back to plain text for legacy notes). */
export function NoteView({ content }: { content: string }) {
  const doc = parseDoc(content);
  if (!doc) return <Text selectable>{content}</Text>;
  return (
    <View style={{ gap: space.sm }}>
      {(doc.content ?? []).map((b, i) => (
        <Block key={i} node={b} />
      ))}
    </View>
  );
}
