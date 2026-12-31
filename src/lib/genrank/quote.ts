const MAX_LENGTH = 120;

// 원문에 그대로 있는 한 문장만 반환. 서식 기호가 문장 안에 섞이면 제외
export function pickQuote(text: string, name: string): string | null {
  for (const line of text.split(/\r?\n/)) {
    for (const part of line.split(/(?<=[.!?。])\s+/)) {
      const sentence = part.replace(/^[\s#>*•\-–]+(?:\d+[.)]\s+)?/, "").trim();
      if (!sentence.includes(name) || sentence.length > MAX_LENGTH) continue;
      if (/\*|\||`|\[|\]|https?:/.test(sentence)) continue;
      if (/[가-힣][.!?。]$/.test(sentence) && text.includes(sentence)) return sentence;
    }
  }
  return null;
}
