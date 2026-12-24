---
description: Format of the daily schedule files under daily-schedule/
paths:
  - "daily-schedule/**"
---

# Daily schedule files (`daily-schedule/YYYY-MM-DD.md`)

The Today timeline of the `workhub-claude-mods` plugin reads them. One line is
one entry:

```
- HH:MM-HH:MM [Label] Title
```

- The label is optional and shown as written.
- Put `[MTG]` on real meetings only. Preparation, focused work and breaks get
  their own label, such as `[準備]`, `[作業]` or `[休憩]` (`MTG` and `休憩`
  have their own colors).
- Time set aside for a task does not go here. Record it on the task:
  `task-cli update <id> --scheduled "YYYY-MM-DD HH:MM" --duration <minutes>`.
- A `hours: HH:MM-HH:MM` line overrides the working hours for that day only.
