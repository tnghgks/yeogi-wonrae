# 여기 원래 뭐였지?

AI가 추천한 맛집 앞을 파면 그 주소에 있던 옛 음식점이 나오는 모바일 웹. 현재 0단계(데이터 판정) 진행 중. 전체 계획은 [docs/PLAN.md](docs/PLAN.md).

## 데이터 만들기

Node.js 22.9 이상 필요.

1. `npm install`
2. `.env.example`을 `.env.local`로 복사하고 키 입력
   - [GenRank API 키](https://www.genrank.com/api-key)
   - 공공데이터포털 인증키. [일반음식점](https://www.data.go.kr/data/15154916/openapi.do)과 [휴게음식점](https://www.data.go.kr/data/15154921/openapi.do) 활용신청 필요(자동승인)
3. 순서대로 실행

```bash
npm run data:fetch     # GenRank 답변 수집
npm run data:permits   # 성동구 인허가 기록 수집
npm run data:build     # 대조 후 data/shops/ 생성
npm run data:report    # docs/DATA-CHECK.md 작성
```

- 다른 동네: `-- --region seoul-jung`
- API 대신 CSV 사용: `npm run data:permits -- 파일.csv`
- 지난 측정 주: `npm run data:fetch -- --week 2026-12-20`
- 자동으로 확정하지 못한 가게는 `data/overrides.json`에 관리번호와 확인 근거를 적은 뒤 공개

```json
{
  "seoul-seongdong": [
    { "name": "가게 이름", "permitId": "관리번호", "evidence": "확인 근거", "checkedOn": "2026-12-31" }
  ]
}
```

`permitId`가 `null`이면 공개 제외.

## 확인

```bash
npm test
npm run typecheck
```

## 데이터 출처

- [GenRank.com](https://www.genrank.com): `GET /api/v2/questions/{slug}/results`
- 행정안전부 식품 인허가 기록: 공공데이터포털 조회서비스
