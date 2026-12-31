import type { Metadata } from "next";
import { Page } from "@/features/shell/Page";
import { getRegion, latestWeek, publishedRegions } from "@/lib/shops/data";
import { koreanDate } from "@/lib/shops/labels";
import { REPO_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "기록을 읽는 법과 한계",
  description: "AI 추천과 옛 음식점 기록을 어디서 가져왔고, 무엇을 알 수 없는지 설명해요.",
  alternates: { canonical: "/about" },
};

export default function About() {
  const regions = publishedRegions.map((slug) => getRegion(slug)!);

  return (
    <Page link={{ href: "/museum", label: "박물관" }}>
      <h1>기록을 읽는 법과 한계</h1>

      <h2>어디서 가져왔나요?</h2>
      <p>
        AI 추천은 <a href="https://www.genrank.com">GenRank.com</a>이 매주 여러 AI에게 같은 질문을 하고 모은
        답변이에요. 옛 가게는 행정안전부의{" "}
        <a href="https://www.data.go.kr/data/15154916/openapi.do">일반음식점</a>과{" "}
        <a href="https://www.data.go.kr/data/15154921/openapi.do">휴게음식점</a> 인허가 기록에서 찾았어요.
      </p>
      <ul>
        {regions.map((r) => (
          <li key={r.slug}>
            {r.name} {r.shops.length}곳: {koreanDate(latestWeek(r.shops))} 주 측정,{" "}
            {koreanDate(r.shops[0]!.permitsAsOf)} 기준 인허가 기록
          </li>
        ))}
      </ul>

      <p>
        지도는 통계청 <a href="https://sgis.kostat.go.kr">통계지리정보서비스</a>가 공공누리 제1유형으로 개방한 행정동
        경계를 <a href="https://github.com/vuski/admdongkor">vuski/admdongkor</a>가 가공한 자료(
        <a href="https://creativecommons.org/licenses/by/4.0/deed.ko">CC BY 4.0</a>)를 단순하게 다듬어 그렸어요. 핀은
        인허가 기록의 좌표에 꽂았고, 겹치는 핀은 조금씩 떨어뜨렸어요.
      </p>

      <h2>옛 가게는 어떻게 골랐나요?</h2>
      <p>
        AI가 추천한 가게의 상호를 영업 중인 인허가 기록과 맞춰 주소를 확인하고, 같은 주소에서 폐업한 음식점을
        찾았어요. 주소를 하나로 확정하지 못한 가게는 싣지 않았어요.
      </p>
      <p>
        지금 가게가 허가를 받기 전에 문을 닫은 곳은 “이 주소에 먼저 있던 가게”, 영업 기간이 겹치는 곳은 “같은
        건물에 있던 가게”라고 적었어요.
      </p>

      <h2>무엇을 알 수 없나요?</h2>
      <ul>
        <li>같은 주소라도 다른 층이나 옆 칸이었을 수 있어요. 큰 건물일수록 그래요.</li>
        <li>이름은 마지막에 등록된 상호예요. 중간에 바뀐 이름은 알 수 없어요.</li>
        <li>기간은 인허가일과 폐업일 기준이에요. 허가를 물려받은 가게는 실제 개업일이 더 늦을 수 있어요.</li>
        <li>업종과 면적은 인허가 서류에 적힌 값이라 실제와 다를 수 있어요.</li>
        <li>왜 문을 닫았는지는 기록에 없어요.</li>
        <li>건물과 간판 모양, 땅속 물건은 상상해서 그린 거예요. 실제로 나온 유물이 아니에요.</li>
      </ul>

      <h2>틀린 기록을 찾았다면</h2>
      <p>
        <a href={`${REPO_URL}/issues/new`}>GitHub에 알려주시면</a> 확인하고 고칠게요.
      </p>
    </Page>
  );
}
