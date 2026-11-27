# GHU 바이탈 온케어 (Vital OnCare)

광주보건대학교 보건계열 10개 학과가 지역 주민을 연령대별로 평가하고, 하나의 건강지도와 맞춤계획으로 함께 관리하는 웹앱입니다. 설치 없이 아이폰 사파리와 안드로이드 크롬에서 실행됩니다.

화면 흐름: 건강확인 → 건강지도 → 맞춤계획 → 지속관리 → 성과보고

## 배포 (GitHub Pages)

```
git init
git add .
git commit -m "Vital OnCare v1.0"
git branch -M main
git remote add origin https://github.com/doong18324-alt/vital-oncare.git
git push -u origin main
```

GitHub 저장소 Settings > Pages > Source를 `main` / `root`로 지정하면 `https://doong18324-alt.github.io/vital-oncare/` 에서 열립니다. 카메라와 동작 센서는 https 주소에서만 동작합니다.

로컬 확인: 폴더에서 `python3 -m http.server 8000` 실행 후 `http://localhost:8000` 접속 (파일을 더블클릭해 열면 ES 모듈이 동작하지 않습니다).

## 구성

- `index.html`, `css/app.css` 화면 틀
- `js/app.js` 라우터와 5단계 화면, 대상자 관리, 성과 양식 자동 작성
- `js/catalog.js` 학과, 영역(ICF), 평가 모듈 목록, 맞춤계획 템플릿
- `js/forms.js` 문진·입력형 34개 도구와 판정 규칙
- `js/learn.js` 주민 교육 안내문 19종
- `js/mods/*.js` 휴대폰 측정·기록·운동처방 등 35개 모듈 (동작 센서, 카메라, 화면, 터치, 이어폰)
- `js/dsp.js` 신호처리 (FFT, POS rPPG, HRV, 흔들림 지표)
- `js/store.js` 기기 내 저장 (localStorage, 사진은 IndexedDB)

## 구글 시트 연동

`apps-script/README.md`를 따라 Apps Script 웹 앱을 배포하고, 앱 설정에서 URL과 TOKEN을 넣으면 대상자·평가결과·맞춤계획·승인 내역(선택 시 사진)이 시트로 자동 전송됩니다.

## 주의

- 건강관리·교육·선별 목적의 시제품이며 진단·치료를 대신하지 않습니다. 계획은 지도교수 확인 후 확정합니다.
- 데이터는 기기 브라우저에만 저장됩니다. 성과보고 화면에서 JSON 백업을 받아 두세요.
- 휴대폰 측정값의 정확도는 아직 기준 장비와 비교 검증하지 않았습니다.
- 외부 라이브러리: MediaPipe Tasks Vision 0.10.14 (Apache-2.0, jsDelivr CDN).
