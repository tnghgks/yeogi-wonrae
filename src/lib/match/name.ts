const NOT_BRANCH = /(전문점|음식점|반점|주점|백화점|제과점|상점|할인점|편의점|매점|서점|다점|노점)$/;
const GENERIC_BRANCH = /^(본점|지점|직영점|\d+호점)$/;
const PLACES =
  "성수역|성수동|성수|서울숲|뚝섬역|뚝섬|왕십리역|왕십리|행당|금호|옥수|응봉|마장|용답|한양대|성동|을지로|명동|충무로|신당|약수|종로|광화문|익선|인사동|안국|혜화|대학로|서울";
const PLACE = new RegExp(`^(${PLACES})$`);
const ATTACHED = new RegExp(`^(.{2,}?)((?:${PLACES})?(?:본점|직영점|지점|\\d+호점)|(?:${PLACES})점)$`);

export type CleanName = { base: string; branch: string | null; full: string };

const HANGUL = /[가-힣]/;

// 괄호 속 영문·한자 병기 제거
const dropGloss = (name: string) => {
  const rest = name.replace(/\([^()]*\)/g, (m) => (HANGUL.test(m) ? m : " "));
  return HANGUL.test(rest) ? rest : name;
};

const tokenize = (name: string) =>
  name
    .replace(/[()[\]{}]/g, " ")
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.replace(/[^\p{L}\p{N}&+]/gu, ""))
    .filter(Boolean);

export function cleanName(raw: string): CleanName {
  const name = raw.normalize("NFKC").replace(/주식회사|\(주\)/g, " ");
  const full = tokenize(name).join("");
  const tokens = tokenize(dropGloss(name));
  let branch = "";
  const last = tokens.at(-1);
  if (tokens.length > 1 && last && /점$/.test(last) && !NOT_BRANCH.test(last)) {
    branch = tokens.pop()!;
    const place = tokens.at(-1);
    if (GENERIC_BRANCH.test(branch) && tokens.length > 1 && place && PLACE.test(place)) {
      branch = tokens.pop()! + branch;
    }
  } else if (tokens.length > 1 && last && PLACE.test(last)) {
    branch = tokens.pop()!;
  }

  let base = tokens.join("");
  if (!branch && !NOT_BRANCH.test(base)) {
    const m = ATTACHED.exec(base);
    if (m) {
      base = m[1]!;
      branch = m[2]!;
    }
  }
  // "성수점", "성수본점", "성수"는 같은 지점으로 취급
  const place = branch.replace(/(본점|직영점|지점|점)$/, "");
  return { base, branch: (/호$/.test(place) ? branch : place || branch) || null, full };
}
