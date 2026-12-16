# Response patterns

## Report a playback fix

The engineering notes report that the loop fix passed a staging check at normal playback speed.
At the end of the loop, playback returned to the start and continued.
The production rollout is scheduled for Friday.

The release team needs the check result and the production schedule.

> The loop fix passed staging at normal playback speed.
> Production rollout is scheduled for Friday.

A customer who reported the bug needs to know when to expect the fix.

### Korean

> 구간 끝에서 반복 재생이 멈추는 문제를 고친 버전을 금요일에 배포할 예정입니다.
> staging에서 기본 속도로 확인한 결과, 구간 끝에서 시작 지점으로 돌아가 재생이 이어졌습니다.

### English

> We plan to release a fix on Friday for the bug that stops playback at the end of a loop.
> In staging at normal speed, playback returned to the start of the loop and continued.

## Recommendation supported by a comparison

The team tested both options on the same hardware and input with 16 concurrent requests.

Choose Option B for this workload because it meets both limits.
Option A uses less memory but exceeds the latency limit.

$$
L_{95}\le 70\,\mathrm{ms}
\quad\land\quad
M\le 256\,\mathrm{MiB}
$$

$L_{95}$ is the 95th percentile of request latency.
$M$ is peak memory use.

| Option | p95 (ms) | Peak memory (MiB) |
| --- | ---: | ---: |
| A | 84 | 96 |
| B | 57 | 180 |

Measure both again under matching conditions if the input or concurrency changes.
