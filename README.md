# 배달 라이더 운행·수입 일지 — 웹 배포 패키지

포항 배달라이더협회 회원 누구나 **피클(Pickle) 앱 없이 일반 웹 브라우저**에서 열어 자기 기록을 남길 수 있도록 만든 독립 실행 패키지입니다.
서버·로그인·데이터베이스가 없고, 기록은 사용자의 브라우저(`localStorage`)에만 저장됩니다. GitHub Pages 같은 정적 호스팅에 폴더째 올리면 바로 동작합니다.

## 파일 구성

| 파일 | 설명 |
| --- | --- |
| `index.html` | 앱 전체(HTML·CSS·JS 포함, 단일 진입점). 외부 의존은 웹폰트 CDN 두 개뿐 |
| `manifest.json` | PWA 매니페스트 (이름 `배달 라이더 운행·수입 일지`, `short_name` `운행일지`, `standalone`) |
| `icon-192.png` / `icon-512.png` | 홈 화면 추가용 앱 아이콘 (파란색·흰색 스쿠터 + 수입 그래프 박스, 자체 제작) |
| `sw.js` | 오프라인용 Service Worker. 화면·아이콘 미리 저장, 인터넷 우선(3초 제한) 후 저장본 표시, 웹폰트 캐시 |
| `README.md` | 이 문서 |
| `LICENSE` (선택) | 배포 시 원하는 라이선스 파일이 있으면 함께 올리세요 |

## 기능 요약

- **오늘 기록**: 날짜별 배민·쿠팡·일반대행·기타·미션달성 매출과 건수(`−`/`+` 스테퍼), 원천징수·산재보험·고용보험 자동 계산(2027-01-01 지급분부터 원천징수 2.2%, 2027년 운행분부터 산재 본인 0.93% — 그 전은 3.3%·0.88%, 고용 0.80% 유지. 원천징수는 배민·쿠팡 정산 예정일 기준, 산재·고용은 운행일 기준), 첫 화면 기기 내 저장 안심 문구, 공제 적용/미적용, 지출(유류비·식비·정비), 주행거리·운행시간·메모, 하루 순수익·콜당 단가·시간당 수익 표시
- **수입 리포트**: 남은 목표, 플러스 지사용 프로모션 설정 카드(목표 바 바로 아래 · 프로모션을 켠 사람에게만 주간 진행률 카드), 내 운행 분석 코치, 명예의 전당(최고 일 매출·**최고 평균단가 + 달성 날짜**·연속 운행·배지 12종), 월간 달력, 주간/월간 누적 요약, 플랫폼별 수익 비중, 요일별 수익 패턴, 오늘/이번 달 목표(매출·건수)
- **매달 나가는 돈(월 고정비, 웹판 전용)**: `수입 리포트`의 `누적 요약` 카드 안 `매달 나가는 돈 설정` 버튼에서 달마다 3항목(유상운송보험·리스/할부·통신·기타)을 넣고 월 합계를 봅니다. 유상운송보험은 내는 방식을 `매달 냄`(기본, 넣은 금액 그대로 한 달 금액) / `1년 치 한 번에`(넣은 금액 ÷12를 원 단위 반올림, 칸 아래에 `한 달 약 OOO원` 표시) 중 고르며, 방식을 바꿔도 입력한 숫자는 지우지 않고 한 달 금액만 다시 계산합니다. 고른 방식(`insMode`)과 입력 원본 금액(`insInput`)을 달별로 기억합니다. 설정 화면에는 `보험료·리스비는 지출의 정비·기타에만 적어요`와 `시간제 보험은 그날 지출의 정비·기타에 적어 주세요.` 두 안내가 함께 보입니다. `이번 달`·`지난달` + 플랫폼 `전체` 보기에서만 세 항목이 모두 0원이 아니면 `매달 나가는 돈 빼고 실제 남은 돈` 한 줄이 보이고(이번 달은 음수일 때 `본전까지 OOO원`, 지난달은 마이너스 금액 그대로 + `콜당 실제 남은 돈`), 주간 보기·단일 플랫폼 보기·0원일 때는 숨깁니다. **달이 바뀌어도 이월됩니다**: 그 달에 저장된 값이 없으면 앞선 달 중 가장 최근 달의 값을 그대로 쓰고, 뒤의 달 값은 쓰지 않습니다. 세 항목을 모두 0원으로 저장하면 그 달에 `명시적 0원` 레코드를 남겨 그 달부터 숨김(이월 중단)으로 기억하며, 0원 레코드도 백업·복원에 그대로 포함됩니다. 지난달 값을 고칠 때 이번 달이 이월 값을 쓰고 있었다면 이번 달 값을 먼저 스냅샷으로 고정해 지난달 수정이 이번 달에 영향을 주지 않습니다. 저장하면 이번 달은 `이번 달` 보기(플랫폼 `전체`)로, 지난달을 고친 경우엔 `지난달` 보기로 전환되고 `저장했어요` 안내가 약 3초간 보입니다. 저장하거나 `지난달(M월)에도 적용할까요?` 질문에 답하면 결과 줄(`#mfixResult`)이 보일 때 상단 고정 탭바·sticky 안내 배너에 가리지 않는 위치로 자동 스크롤되고(질문이 뜬 첫 저장 때는 질문 상자로 스크롤), 0원 저장처럼 결과 줄이 숨겨지면 설정 버튼(`#mfixOpen`) 쪽으로 스크롤합니다. 설정 입력칸은 흰 배경·연한 테두리라 누르기 전에도 또렷하게 보입니다. 달별 저장 키는 `phdra_log_monthly_fixed`이며, 지난달에도 자체 값·앞선 달 값이 모두 없는 완전 첫 입력일 때만 `지난달(M월)에도 적용할까요?`를 물어 선택한 대로만 지난달에 채웁니다.
- **⚡ 플러스 프로모션(웹판 전용)**: `오늘 기록` 탭 날짜 이동줄·안심 문구 바로 아래의 한 줄 바(`⚡ 플러스 지사용 프로모션 설정` · 우측 `꺼짐`/`켜짐`)로 진입합니다(기본 OFF — 켜지 않은 라이더의 화면·계산은 그대로). OFF일 때는 한 줄 컴팩트 바만 보이고, 바를 누르면 켜지면서 바로 아래(또는 `수입 리포트` 맨 위 `남은 목표` 목표 바 바로 아래에 놓인 프로모션 카드의 `규칙 수정`)에 같은 `플러스 지사용 프로모션 설정` 패널이 열립니다. 패널 상단의 `정산구간`(`월요일~일요일` / `수요일~화요일`) 버튼으로 그 지사의 정산구간을 고르며, `수입 리포트` → `누적 요약`의 주간 기준(`weekModeSeg`)과 양방향으로 즉시 동기화됩니다(어느 쪽에서 바꿔도 다른 쪽과 패널의 주간 날짜 표기·프로모션 계산·진행률이 바로 다시 계산되고 `phdra_log_summary_week_mode`에 저장됩니다). 월·화요일에 정산구간을 바꿔 주간 키가 달라졌는데 바꾼 뒤의 주에 저장된 규칙이 없으면, 직전에 보던 규칙을 저장 없이 이어서 보여 주며(이미 저장된 지난주 규칙은 그대로), 설정 패널에서 저장 전에 정산구간을 바꿔도 입력 중인 값은 지우지 않습니다. ON이면 바에 이번 주 규칙 요약(예: `이번 주 · 배민 131건부터 +1,000원 · 쿠팡 150건부터 +1,800원`)이 보이고, 규칙을 하나도 저장하지 않고 닫으면 다시 OFF로 돌아갑니다. 설정 패널에서 적용 대상 3종(`배민 단독` · `쿠팡 단독` · `배민+쿠팡 합산`, 각각 ON/OFF·복수 설정 가능)별로 **매 콜 추가**(1건부터 콜당 `+X원`, 주간 건수 × 금액 · 입력줄 `1건부터 콜당 + [0] 원`)와 **기준 건수부터 추가**(`N건부터` 포함 단일 기준, 적용 건수 = `max(0, 건수 - (N-1))`, 콜당 `+X원` · 입력줄 `[예: 131] 건부터 콜당 + [0] 원`, 두 가지 동시 합산 가능 · 라벨은 굵고 큰 글씨 + 파란 포인트 바로 강조)을 넣고, 선택 메모로 `지급 요건`(예: `수락률 90% 이상`)을 적습니다. 구간 기준은 `N번째 건부터` 하나로 통일되어 있으며, 예전 초과 기준(`tierMode: "after"`) 저장값·백업은 읽을 때 `N+1건부터`로 자동 변환해 적용 건수를 그대로 이어받습니다. 규칙은 **주간 키별로 저장·이월**되어 주간 기준(`월요일~일요일` / `수요일~화요일`, 패널의 정산구간 선택과 누적 요약의 주간 기준이 같은 설정)에 따라 그 주에 저장된 규칙이 없으면 앞선 주 중 가장 최근 규칙을 이어 쓰며(뒤 주 값은 쓰지 않음), 이번 주 규칙을 바꿔도 지난주 규칙·계산 금액은 바뀌지 않습니다. `오늘 기록` 바에서 열면 언제나 이번 주 규칙을, `수입 리포트` 프로모션 카드에서 열면 누적 요약 필터가 정한 그때 보는 기간(지난주 등)의 규칙을 고칩니다. 지급 요건 메모가 있는 규칙은 주간 카드의 `요건 달성` 토글을 체크해야만 합산되며, 미체크 시 예상 금액은 흐리게 + `요건 미달 시 0원`으로 표시되고 총수입·공제·정산에서 빠집니다. 주간 카드에는 `배민+쿠팡 88 / 100건 (12건 남음)` 진행률 바와 `131건부터 20건 적용 → +20,000원 예정` 같은 달성 금액이 보이고, 요건 달성된 예상 프로모션은 누적 요약의 기간(`이번 주 / 지난주 / 이번 달 / 지난달` — 월간은 그 주의 마지막 날(월~일=일요일, 수~화=화요일)이 속한 달에만 한 번 합산하며 프로모션 카드에 `주 마지막 날 기준 달에 합산` 안내 표시)별 **총수입·법정 공제(2027년 원천징수 2.2%·산재 0.93%·고용 0.80%, 2026년 이하 3.3%·0.88%·0.80%)·실수입·순수익**과 **정산 예정일** 카드(배민 단독=배민 정산일, 쿠팡 단독=쿠팡 정산일, 합산=둘 중 늦은 날·`합산` 배지)에 세후 예상 금액으로 자동 합산됩니다. 프로모션 공제는 그 주 기록에서 실제로 켜져 있는 공제 항목(원천징수·산재·고용)에만 적용하며, 공제 `없음`이거나 공제가 0원인 기록만 있는 주는 프로모션 공제도 0원입니다(수입 리포트와 정산 예정일이 같은 함수·기준). 대표 `1콜당 평균단가`는 기존대로 기타·미션·프로모션을 뺀 순수 기본 배달료 기준이며, 프로모션이 있을 때만 그 아래에 `프로모션 포함 1콜당 평균단가`를 작게 병기합니다. 총액만 입력한 날은 플랫폼 건수가 없어 계산에서 빠집니다.
- **데이터 백업 · 복원**(웹판 추가): `수입 리포트` 탭 최하단 카드에서 백업 JSON 저장 / 불러오기. 기록이 있으면 마지막 백업 후 7일 이상(또는 백업 이력 없음)일 때 상단에 주간 백업 권장 알림이 뜹니다. 방문 통계는 GA4로 익명 `page_view`와 저장·수정·삭제 버튼 횟수(`rider_log_save` — `mode`: `new`/`edit`, `rider_log_delete`)만 집계하며 금액·건수·날짜·메모 등 기록 내용은 외부로 전송하지 않습니다.
- **안전 안내 배너**: 저장 실패(용량 초과·시크릿 모드 차단) 시 상단에 경고, 자정을 넘겨 날짜가 바뀌면 `오늘로 이동 / 계속 보기` 배너가 표시됩니다. 두 배너는 스크롤을 내려도 탭 바 바로 아래에 고정(`sticky`)되며 동시에 떠도 겹치지 않게 쌓입니다. 오늘 날짜로 이동하면 날짜 바뀜 배너는 자동으로 닫힙니다.
- **오프라인 사용(Service Worker, 웹판 전용)**: 한 번 열어 두면 인터넷이 끊겨도 화면이 열리고 기록을 계속 남길 수 있습니다. 페이지는 `인터넷 먼저(cache: 'no-cache', 3초 제한) → 안 되면 저장본`으로 열고, 정상 응답(200)일 때만 저장본을 바꿉니다. 오프라인이면 상단에 `인터넷 없이 사용 중 · 기록은 이 폰에 저장돼요`가 뜨고 연결되면 사라집니다. 새 버전이 준비되면 `새 버전이 있어요 [새로고침]` 배너가 뜨며, **입력 중에 자동으로 새로고침하지 않고** `[새로고침]`을 눌렀을 때만 새 버전으로 바뀝니다. 구글 통계(`googletagmanager`·`google-analytics`)와 `GET`이 아닌 요청은 가로채지 않습니다.
- **카카오톡 인앱 안내**: 카카오톡에서 연 경우(UA에 `KAKAOTALK`) 상단에 안내 배너를 보여 주며, `닫기(오늘 숨기기)`를 누르면 그날은 숨깁니다. 일반 브라우저에는 표시되지 않습니다.
- 흰색·연한 하늘색 고정 톤(`color-scheme: light`, `theme-color #F5F9FF`), 협회 홈페이지(`https://phdra26.github.io/`) 푸터 바로가기 유지

### 피클 미니앱 원본과 다른 점 (웹 배포용 조정)

1. **저장 키 네임스페이스** — 같은 출처(`phdra26.github.io`)의 다른 페이지와 `localStorage` 키가 겹치지 않도록 모든 키에 `phdra_log_` 접두사를 붙였습니다.
   - 날짜별 기록: `phdra_log_log_YYYY-MM-DD`
   - 목표: `phdra_log_goal_daily`, `phdra_log_goal_monthly`, `phdra_log_goal_daily_sales`, `phdra_log_goal_daily_count`, `phdra_log_goal_monthly_sales`, `phdra_log_goal_monthly_count`
   - 자동 원천징수 기본값: `phdra_log_auto_withholding_default`
   - 산재·고용보험 자동 기본값: `phdra_log_auto_industrial_default`, `phdra_log_auto_employment_default`
   - 백업 기록: `phdra_log_last_backup_at` (마지막 백업 시각), `phdra_log_backup_alert_hide` (백업 알림 오늘 숨기기 날짜)
   - 카카오톡 안내 배너: `phdra_log_kakao_alert_hide` (안내 배너 오늘 숨기기 날짜)
   - 축하 카드 확인 기록: `phdra_log_honor_ack`
   - 매달 나가는 돈: `phdra_log_monthly_fixed` (`{ "YYYY-MM": { insMode: "month"|"year", insInput, insurance, lease, telecom } }`, 금액은 원·`insurance`는 한 달 기준 보험료(`year`면 `Math.round(insInput/12)`)), `phdra_log_monthly_fixed_ack` (첫 입력 `지난달에도 적용할까요?` 질문에 답한 표시). 예전 형식(`insuranceYear`)만 있는 값은 연 입력으로 읽어 호환합니다.
   - 플러스 프로모션: `phdra_log_plus_promo` (`{ on: true, weeks: { "YYYY-MM-DD": { rules: { baemin|coupang|both: { on, fixed, tierN, tierAmt, reqNote } }, reqMet: { baemin|coupang|both: true } } }, carry?: { key, wmode, rules, reqMet } }`, 구간은 `tierN`번째 건부터 포함 단일 기준, 주 키는 주간 기준과 무관하게 그 주 시작일이 속한 주의 월요일 날짜. 이월된 주의 `요건 달성`은 모두 미체크로 시작합니다. 예전 `tierMode: "after"` 저장값·백업은 읽을 때 `tierN + 1`로 자동 변환합니다. `carry`는 월·화요일에 정산구간을 바꿔 주간 키가 달라졌고 새 주에 저장된 규칙이 없을 때 직전에 보던 저장 규칙을 저장 없이 이어 보여 주는 별도 항목으로, `weeks`에 섞지 않고 저장 당시 정산구간(`wmode`: `mon`|`coupang`)과 지금 정산구간이 같을 때만 적용합니다. 그 주에 규칙을 저장하거나 요건 달성을 누르면 `weeks` 값을 쓰고 `carry`를 지웁니다. `carry`가 없는 예전 저장값도 그대로 읽습니다).
   - 누적 요약 필터: `phdra_log_summary_week_mode`, `phdra_log_summary_platform`, `phdra_log_summary_week_offset`
2. **외부 웹폰트** — [Pretendard](https://github.com/orioncactus/pretendard)(jsDelivr)와 JetBrains Mono(Google Fonts)를 `<link>`로 불러오고, 차단·오프라인이면 `system-ui` 등 시스템 폰트로 자연스럽게 폴백합니다.
3. **PWA / 홈 화면 추가 메타** — `manifest.json`, `apple-touch-icon`, `theme-color`, `description`·`og:title`·`og:description` 추가. 브라우저 메뉴의 "홈 화면에 추가"로 앱처럼 열 수 있습니다(HTTPS 필요).
4. **백업 · 복원 UI** — 브라우저 기본 `confirm()`/`alert()` 대신 페이지 내 확인 시트를 사용합니다.
5. **개인 데이터 무포함** — 윤철님의 실제 기록·시드 데이터·하드코딩된 금액은 들어 있지 않습니다. 빈 상태로 시작합니다.

## 백업 파일 형식

`백업 파일 저장`을 누르면 `phdra-income-backup-YYYY-MM-DD.json` 파일이 내려받아집니다.

```json
{
  "schema": "phdra-rider-income-log-v1",
  "exported_at": "2026-12-22T01:35:00.000Z",
  "entries": {
    "2026-12-22": {
      "mode": "platform",
      "baemin": 50000, "baeminCount": 10,
      "coupang": 120000, "coupangCount": 30,
      "daehaeng": 0, "daehaengCount": 0,
      "other": 0, "otherCount": 0, "mission": 5000,
      "total": 0, "deliveries": 40,
      "fuel": 10000, "food": 5000, "repair": 0,
      "withholding": 5770, "industrial": 1230, "employment": 1120,
      "autoWithholding": true, "autoIndustrial": true, "autoEmployment": true,
      "deductionEnabled": true,
      "km": 85.5, "hours": 8, "minutes": 30, "memo": ""
    }
  },
  "settings": {
    "dailySales": 200000,
    "dailyCount": 50,
    "monthlySales": 5000000,
    "autoWithholdingDefault": true,
    "autoIndustrialDefault": true,
    "autoEmploymentDefault": true,
    "monthlyFixed": {
      "2026-12": { "insMode": "year", "insInput": 1200000, "insurance": 100000, "lease": 300000, "telecom": 50000 }
    },
    "plusPromo": {
      "on": true,
      "weeks": {
        "2026-12-28": {
          "rules": {
            "baemin": { "on": true, "fixed": 0, "tierN": 131, "tierAmt": 1000, "reqNote": "" },
            "coupang": { "on": false, "fixed": 0, "tierN": 0, "tierAmt": 0, "reqNote": "" },
            "both": { "on": false, "fixed": 0, "tierN": 0, "tierAmt": 0, "reqNote": "" }
          },
          "reqMet": {}
        }
      }
    }
  }
}
```

- `settings.monthlyFixed`는 매달 나가는 돈(`phdra_log_monthly_fixed`) 전체입니다. 이 항목이 없는 예전 백업도 오류 없이 복원되며(병합은 기존 값을 그대로 둠, 덮어쓰기는 기록·설정을 백업 내용으로만 교체), `monthlyFixed`가 있는 새 백업은 덮어쓰기·병합 모두에서 달별 금액과 유상운송보험 내는 방식(`insMode`)·입력 금액(`insInput`)까지 그대로 되돌립니다.
- `settings.plusPromo`는 플러스 프로모션(`phdra_log_plus_promo`)의 켜짐 여부·주별 규칙·요건 달성·이어 보기 규칙(`carry`)입니다. 이 항목이 없는 예전 백업과 `carry`가 없는 예전 백업도 오류 없이 복원되며(병합은 기존 프로모션 설정을 그대로 둠, 덮어쓰기는 백업 내용으로만 교체), 병합 시에는 주별로 기존 주를 두고 백업의 주만 바꿉니다. 병합에서 백업에 `carry`가 있으면 그것을 쓰고, 없으면 기존 `carry`를 둡니다.

- 복원 시 `schema`가 `phdra-rider-income-log-v1`인지, `entries`의 날짜가 실제 `YYYY-MM-DD`인지 검증합니다. 손상된 JSON·다른 형식·빈 데이터는 카드 안에 친절한 오류 메시지로 안내합니다.
- **기존 데이터와 병합**: 같은 날짜 기록과 백업에 들어 있는 설정만 바꾸고, 백업에 없는 기존 날짜는 그대로 둡니다.
- **전체 덮어쓰기**: 이 기기의 `phdra_log_*` 기록·설정을 모두 지우고 백업 내용으로만 바꿉니다.
- 복원은 원자적으로 동작합니다: 복원 전 `phdra_log_*` 전체를 스냅샷해 두고, 쓰기(`저장`/`삭제`)가 하나라도 실패하면(용량 부족 등) 스냅샷 그대로 되돌린 뒤 실패 경고를 표시합니다. 성공했을 때만 “불러왔어요”가 표시됩니다.
- 복원 후 화면(오늘 기록·수입 리포트(달력·통계·명예의 전당·목표))이 즉시 다시 그려집니다.

## GitHub Pages 배포 방법

`phdra26` 계정에는 현재 공개 저장소 `phdra26.github.io` 하나만 있습니다. 아래 둘 중 하나를 고릅니다.

### 방법 A — 새 저장소 `phdra26/rider-income-log` (권장)

- 주소: `https://phdra26.github.io/rider-income-log/`
- 기존 협회 홈페이지 저장소(`phdra26.github.io`)는 전혀 수정하지 않습니다. 이 패키지 전용 저장소라 관리·롤백이 쉽습니다.

```bash
# 예시: 이 폴더에서 git 저장소를 만들고 phdra26 계정으로 새 공개 저장소를 생성·푸시
cd phdra-rider-income-log-web
git init -b main
git add .
git commit -m "Add standalone rider income log web app"
gh repo create phdra26/rider-income-log --public --source=. --remote=origin --push \
  --description "배달 라이더 운행·수입 일지 (웹)"
# GitHub Pages 활성화 (main 브랜치 루트)
gh api -X POST repos/phdra26/rider-income-log/pages \
  -f 'source[branch]=main' -f 'source[path]=/'
```

또는 GitHub 웹에서: 저장소 생성 → 이 폴더의 파일 업로드 → **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.

### 방법 B — 기존 `phdra26.github.io` 저장소의 `rider-log/` 하위 폴더

- 주소: `https://phdra26.github.io/rider-log/`
- 이미 Pages가 켜져 있어(브랜치 `main`, 루트, 상태 `built`) 폴더를 추가하고 push하면 바로 서빙됩니다.
- 기존 루트 `index.html` 등 파일은 그대로 두고 `rider-log/` 폴더만 추가합니다.

```bash
git clone https://github.com/phdra26/phdra26.github.io.git
mkdir -p phdra26.github.io/rider-log
cp phdra-rider-income-log-web/* phdra26.github.io/rider-log/
cd phdra26.github.io && git add rider-log && git commit -m "Add rider income log web app" && git push
```

> 두 방법 모두 주소가 `phdra26.github.io` 출처이므로 브라우저 저장소를 사이트와 공유합니다. 이 패키지의 모든 키는 `phdra_log_` 접두사라 기존 홈페이지·후원 페이지 키와 충돌하지 않습니다.

### 배포 후 확인 체크리스트

1. 배포 주소가 200으로 열리고, 상단 탭(오늘 기록 / 수입 리포트)과 푸터 협회 링크가 보이는지
2. `manifest.json`, `icon-192.png`, `icon-512.png`가 모두 200으로 응답하는지
3. `수입 리포트` 탭 맨 아래 **데이터 백업 · 복원** 카드에서 백업 저장 → 새 브라우저(또는 시크릿 창)에서 불러오기가 되는지
4. 모바일 브라우저 메뉴의 "홈 화면에 추가"로 설치했을 때 이름 `운행일지`와 아이콘이 나오는지 (HTTPS에서만 동작)
5. 한 번 연 뒤 비행기 모드(오프라인)로 새로고침해도 화면이 열리고 상단에 `인터넷 없이 사용 중 · 기록은 이 폰에 저장돼요`가 뜨는지

### 업데이트할 때 (Service Worker)

- `sw.js`는 캐시 이름 `phdra-income-log-v11`(화면·아이콘), `phdra-income-log-font-v1`(웹폰트)만 씁니다. 새 버전을 낼 때 `sw.js`의 `SW_BUILD`(`2027-01-02.6`)와 `APP_CACHE` 버전을 올리면, 사용자 화면에 `새 버전이 있어요 [새로고침]` 배너가 뜨고 `[새로고침]`을 누를 때만 교체되며, 활성화할 때 이전 `phdra-income-log-v1`~`v10` 캐시는 지워집니다.
- 옛 캐시 정리는 `phdra-income-log-`로 시작하는 캐시만 지웁니다. 같은 도메인(`phdra26.github.io`)의 협회 홈페이지 캐시는 건드리지 않습니다.
- `sw.js` 등록 범위는 `./`(`/rider-income-log/`)라서 협회 홈페이지에는 영향이 없습니다.

## 주의 사항

- 기록은 **그 브라우저의 저장 공간에만** 남습니다. 서버 동기화가 없으므로 폰을 바꾸거나 브라우저 캐시/사이트 데이터를 지우면 사라집니다. 반드시 `백업 파일 저장`으로 백업해 두세요.
- 시크릿(비공개) 창에서는 창을 닫으면 기록이 사라집니다.
- 백업 JSON에는 개인 운행·수입 기록이 들어 있으니 공유하지 마세요. 복원은 같은 앱 화면의 `백업 불러오기`로만 하면 됩니다.
- 외부 폰트 CDN이 막힌 환경에서도 시스템 폰트로 동작합니다 (기능에는 영향 없음).
- 이 패키지는 `mini-apps/rider-income-log/index.html`의 최신 버전(최고 평균단가 + 달성 날짜 포함)을 기반으로 하며, 원본 미니앱과 저장값은 건드리지 않았습니다.

## 폰트·아이콘

- **Pretendard** — SIL Open Font License 1.1, jsDelivr CDN(`cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9`)
- **JetBrains Mono** — SIL Open Font License 1.1, Google Fonts
- **앱 아이콘** — 이 패키지를 위해 Pillow로 새로 그린 자체 제작 이미지 (외부 이미지 사용 없음)
