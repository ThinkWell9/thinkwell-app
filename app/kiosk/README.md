# 입구 패드 출결 (/kiosk)
- 올릴 곳: thinkwell-app 저장소 `app/kiosk/` → 주소 https://thinkwell9.github.io/thinkwell-app/app/kiosk/
- 처음 한 번: 패드에서 주소 열기 → kiosk 역할 계정(이메일·비밀번호)으로 로그인 → 사파리/크롬 '홈 화면에 추가'. 설정 화면은 왼쪽 위 '씽크웰'을 3번 빠르게 누르면 다시 열림.
- 학생은 출결 번호 4자리(students.checkin_pin) → kiosk_tap RPC. 처음 누르면 등원, 2분 뒤 다시 누르면 하원.
- 화면에는 이름 앞 글자만(예: 민○). 가로 화면이면 왼쪽 안내, 오른쪽 키패드.
- 필요한 DB: 20261213000007_kiosk_checkin.sql, kiosk 역할 계정(memberships.role='kiosk'), 학생별 checkin_pin.
- 계정은 비밀번호 로그인(메일 링크 아님). Supabase Auth에서 이메일+비밀번호 가입이 켜져 있어야 함.
