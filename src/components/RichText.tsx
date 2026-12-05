// Renders editorial text where `backticks` mark inline code. Nothing else is interpreted,
// so content files cannot inject markup.
export function RichText({ text }: { text: string }) {
  return <>{text.split('`').map((part, i) => i % 2 === 1 ? <code key={i}>{part}</code> : part)}</>;
}
