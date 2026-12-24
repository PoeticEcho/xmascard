# 🎄 산타의 크리스마스 편지 (xmascard)

북극 우체국(North Pole Post Office)에서 온 크리스마스 편지 카드입니다. 단일 `index.html` 안에 폰트·이미지·음악이 모두 들어 있는 정적 페이지라서 별도 빌드 없이 그대로 호스팅할 수 있습니다.

- 왼쪽 위 **North Pole** 로고를 누르면 받는 사람 이름과 영상 편지를 설정할 수 있습니다.
- 선택한 영상은 서버에 올라가지 않고 그 기기에서만 재생됩니다.
- 외부 요청 없이 오프라인에서도 열립니다.

## 파일

| 파일 | 설명 |
| --- | --- |
| `index.html` | 카드 본체 (HTML + CSS + 인라인 스크립트, 폰트·이미지·오디오 내장) |
| `christmas-og.jpg` | 공유용 OG 이미지 (1200×630, JPEG) |

## 로컬에서 보기

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## Vercel 배포

정적 사이트라 설정 없이 바로 배포됩니다.

```bash
npx vercel        # 미리보기 배포
npx vercel --prod # 프로덕션 배포
```

또는 Vercel 대시보드에서 **Add New → Project → Import Git Repository**로 이 저장소를 선택하고 Framework Preset을 **Other**, Root Directory를 기본값(`./`)으로 두면 됩니다.

### 배포 후 할 일

배포 도메인이 정해지면 `index.html`의 `og:image`와 `twitter:image`를 절대 주소로 바꿔 주세요. (현재는 상대 경로 `christmas-og.jpg`)

```html
<meta property="og:image" content="https://<배포 도메인>/christmas-og.jpg">
<meta name="twitter:image" content="https://<배포 도메인>/christmas-og.jpg">
```

카카오톡·슬랙·X 등에 링크를 붙였을 때 미리보기 이미지가 뜨려면 절대 주소여야 합니다.

## 라이선스

내장 폰트는 각 폰트의 라이선스(SIL Open Font License 1.1 등, `index.html` 주석 참고)를 따릅니다.
