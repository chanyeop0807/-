# 수시 도우미

내신 계산, 등급별 인원, 일정·D-day, 탐구·독서·활동 기록장. 서버 없이 모든 데이터는 브라우저 localStorage에만 저장됩니다.

## 로컬 실행

ES 모듈이라 파일을 더블클릭(`file://`)하면 열리지 않습니다. 프로젝트 폴더에서:

```
python3 -m http.server 8000
```

후 http://localhost:8000 접속 (Windows는 `python -m http.server 8000`).

## 테스트

Node 18+ 필요. `npm test` (내부적으로 `node --test tests/`).

## 배포 (GitHub Pages)

저장소 Settings → Pages → Branch를 `main`, 폴더를 `/ (root)`로 지정. 이후 `git push origin main` 하면 자동 반영됩니다.

## 로그인 (틀만 있음)

일정·기록장에서 저장할 때만 로그인 화면이 뜹니다. 지금은 `js/auth.js`의 `AUTH_MODE = 'demo'`라 실제 계정과 연결되지 않고, 데이터도 여전히 localStorage에 저장됩니다. 실제로 연결할 때는 `signIn`/`signOut`/`getSession` 안쪽만 바꾸면 됩니다.
