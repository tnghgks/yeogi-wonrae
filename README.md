# 여기 원래 뭐였지?

배포: https://yeogi-wonrae.vercel.app

AI가 추천한 맛집 앞을 파면 그 주소에 있던 옛 음식점이 나오는 모바일 웹. 3D 서울 지도에서 가게를 골라 땅을 파고, 찾은 간판을 박물관에 모으고, 한 줄로 공유하는 기능 제공. 전체 계획은 [docs/PLAN.md](docs/PLAN.md).

## 실행

저장소에 데이터가 포함되어 있어 키 없이 실행 가능.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # 배포용 빌드
```

배포 주소가 Vercel 기본 주소가 아니면 `SITE_URL` 환경 변수에 지정.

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
npm run data:map       # 서울 경계 생성(행정 구역이 바뀔 때만)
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
npm run lint
```

## 데이터 출처

- [GenRank.com](https://www.genrank.com): `GET /api/v2/questions/{slug}/results`
- 행정안전부 식품 인허가 기록: 공공데이터포털 조회서비스
- 지도 경계(`npm run data:map`으로 단순화): 본 데이터는 통계청 통계지리정보서비스(SGIS, https://sgis.kostat.go.kr)에서 공공누리 제1유형으로 개방한 행정동 경계를 가공한 것이며(가공: vuski/admdongkor, https://github.com/vuski/admdongkor), CC BY 4.0으로 배포됩니다.
- 화면 글꼴: [Pretendard](https://github.com/orioncactus/pretendard), SIL Open Font License 1.1
- 간판 글꼴: [Black Han Sans](https://github.com/zesstype/Black-Han-Sans), [Do Hyeon](https://fonts.google.com/specimen/Do+Hyeon), [Jua](https://fonts.google.com/specimen/Jua), [Song Myung](https://fonts.google.com/specimen/Song+Myung), SIL Open Font License 1.1 (`assets/*-OFL.txt`)
