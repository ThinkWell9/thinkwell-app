# 입구 패드 출결 (/kiosk)
- 올릴 곳: thinkwell-app 저장소 `app/kiosk/` → 주소 https://thinkwell9.github.io/thinkwell-app/app/kiosk/
- 처음 한 번(계정·비밀번호 없음): 관리 앱에서 '패드 연결' → 6자리 코드(10분) → 패드 화면에 입력 → 끝. 그다음 '홈 화면에 추가'. 설정 화면은 왼쪽 위 '씽크웰'을 3번 빠르게 누르면 다시 열림.
- 패드는 기기 열쇠(localStorage 'tw-kiosk-device')로 kiosk_tap_device(token, pin) 호출. 만료 없음. 잃어버리면 관리 앱에서 kiosk_device_revoke.
- 학생은 출결 번호 4자리(students.checkin_pin). 처음 누르면 등원, 2분 뒤 다시 누르면 하원. 화면에는 이름 앞 글자만(예: 민○).
- 필요한 DB: 20261213000007(ops 77_1·77_2) + 20261214000030_kiosk_device.sql.
