const MAX_LENGTH = 120;
const MARKUP = /\*|\||`|\[|\]|https?:/;

// 원문에 그대로 있는 한 문장만 반환. 서식 기호가 문장 안에 섞이면 제외
export function pickQuote(text: string, name: string): string | null {
  const usable = (s: string) =>
    s.length <= MAX_LENGTH && !MARKUP.test(s) && /[가-힣][.!?。]$/.test(s) && text.includes(s);

  for (const line of text.split(/\r?\n/)) {
    const content = line.replace(/^[\s#>*•\-–]+(?:\d+[.)]\s+)?/, "");
    // "**가게**: 설명" 형식은 설명의 첫 문장 사용
    const label = /^\s*(?:\d+[.)]\s*)?\**([^*:]+?)\**\s*[:：]\**\s*(.+)$/.exec(content);
    if (label?.[1]!.includes(name) && label[1]!.length <= name.length + 20) {
      const first = sentences(label[2]!)[0];
      if (first && usable(first)) return first;
    }
    const found = sentences(content).find((s) => s.includes(name) && usable(s));
    if (found) return found;
  }
  return null;
}

const sentences = (line: string) => line.split(/(?<=[.!?。])\s+/).map((s) => s.trim());
