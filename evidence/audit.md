# RelayMinute · Airport reminder audit

Scenario RM 204 · 12 January 2027 · Seoul local time. Synthetic notices and a simulated reminder queue.

Meko 1.20261215.0 · local capture · 17 decisions · 5 reschedules · 9 unchanged · 7 ignored inputs.
All 17 decisions reproduced in order. Local deterministic policy. No generative model calls. Embedding token counts unavailable.

## Setup

- Meko / conversation_create · 6.22 ms · Open an isolated run
- Meko / datapack_create · 2.97 ms · Separate this trip from all other runs
- Meko / conversation_create · 2.29 ms · Open Intake history
- Meko / conversation_create · 2.82 ms · Open Planner history
- Meko / conversation_create · 1.93 ms · Open Dispatcher history
- Meko / knowledgebase_upload_file · 9.19 ms · Index the airport policy
- Meko / knowledgebase_document_status · 5.48 ms · Wait for searchable policy
- Meko / memory_add · 71 ms · Share traveller settings with the planner

## 1. A ticket sets the first reminder

R01 / ticket / reported 2027-01-12T06:55:00+09:00 / received 2027-01-12T06:55:00+09:00

Input {} on 2027-01-12

Schedule · — → 08:05

Both arrival deadlines are 09:05. Allow 60 minutes for the drive. One reminder scheduled for 08:05.

**Intake** The ticket sets takeoff, check-in and the planned drive.

**Planner** Flight target 09:05. Desk target 09:05. Arrive by 09:05 after a 60 min drive.

**Dispatcher** Both arrival deadlines are 09:05. Allow 60 minutes for the drive. One reminder scheduled for 08:05.

- Meko / conversation_get · 2.96 ms · Read last completed reminder from Meko
- Local / verify · 0.292 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 2.3 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 7.76 ms · Intake records decision 1
- Meko / conversation_get · 2.89 ms · Read Intake evidence for the next step
- Meko / memory_search · 58.05 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 35.47 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.762 ms · Calculate both arrival deadlines
- Meko / conversation_get · 2.38 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 1.67 ms · Planner records decision 1
- Meko / conversation_get · 2.09 ms · Read Planner evidence for the next step
- Local / dispatch · 0.649 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 2.43 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 2.07 ms · Dispatcher records decision 1
- Meko / conversation_get · 1.45 ms · Read Dispatcher evidence for the next step

## 2. Flight delayed by one hour

R02 / airline / reported 2027-01-12T07:01:00+09:00 / received 2027-01-12T07:01:00+09:00

Input {"departure":"2027-01-12T13:05:00+09:00"} on 2027-01-12

Keep · 08:05 → 08:05

Check-in still needs you there by 09:05. Allow 60 minutes for the drive. No second alert.

**Intake** The airline report matches the trip and date. It was 0 min old on receipt.

**Planner** Flight target 10:05. Desk target 09:05. Arrive by 09:05 after a 60 min drive.

**Dispatcher** Check-in still needs you there by 09:05. Allow 60 minutes for the drive. No second alert.

- Meko / conversation_get · 5.34 ms · Read last completed reminder from Meko
- Local / verify · 0.162 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 2.86 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 2.73 ms · Intake records decision 2
- Meko / conversation_get · 1.69 ms · Read Intake evidence for the next step
- Meko / memory_search · 23.07 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 27.48 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.135 ms · Calculate both arrival deadlines
- Meko / conversation_get · 3.38 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 3.11 ms · Planner records decision 2
- Meko / conversation_get · 7.35 ms · Read Planner evidence for the next step
- Local / dispatch · 0.356 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 2.41 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 2.53 ms · Dispatcher records decision 2
- Meko / conversation_get · 4.35 ms · Read Dispatcher evidence for the next step

## 3. A later check-in deadline

R03 / airport / reported 2027-01-12T07:03:00+09:00 / received 2027-01-12T07:03:00+09:00

Input {"cutoff":"2027-01-12T10:15:00+09:00"} on 2027-01-12

Move later · 08:05 → 09:05

Both arrival deadlines are 10:05. Allow 60 minutes for the drive. Replace the previous reminder. 60 min later.

**Intake** The airport report matches the trip and date. It was 0 min old on receipt.

**Planner** Flight target 10:05. Desk target 10:05. Arrive by 10:05 after a 60 min drive.

**Dispatcher** Both arrival deadlines are 10:05. Allow 60 minutes for the drive. Replace the previous reminder. 60 min later.

- Meko / conversation_get · 2.98 ms · Read last completed reminder from Meko
- Local / verify · 0.03 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 1.98 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 2.69 ms · Intake records decision 3
- Meko / conversation_get · 4.66 ms · Read Intake evidence for the next step
- Meko / memory_search · 20.85 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 24.93 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.058 ms · Calculate both arrival deadlines
- Meko / conversation_get · 1.55 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 1.34 ms · Planner records decision 3
- Meko / conversation_get · 13.18 ms · Read Planner evidence for the next step
- Local / dispatch · 0.324 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 2.82 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 1.98 ms · Dispatcher records decision 3
- Meko / conversation_get · 1.9 ms · Read Dispatcher evidence for the next step

## 4. Traffic adds 25 minutes

R04 / roads / reported 2027-01-12T07:05:00+09:00 / received 2027-01-12T07:05:00+09:00

Input {"travel":85} on 2027-01-12

Move earlier · 09:05 → 08:40

Both arrival deadlines are 10:05. Allow 85 minutes for the drive. Replace the previous reminder. 25 min earlier.

**Intake** The roads report matches the trip and date. It was 0 min old on receipt.

**Planner** Flight target 10:05. Desk target 10:05. Arrive by 10:05 after a 85 min drive.

**Dispatcher** Both arrival deadlines are 10:05. Allow 85 minutes for the drive. Replace the previous reminder. 25 min earlier.

- Meko / conversation_get · 2.78 ms · Read last completed reminder from Meko
- Local / verify · 0.03 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 1.88 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 2.12 ms · Intake records decision 4
- Meko / conversation_get · 1.4 ms · Read Intake evidence for the next step
- Meko / memory_search · 22.07 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 24.56 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.082 ms · Calculate both arrival deadlines
- Meko / conversation_get · 2.67 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 2.33 ms · Planner records decision 4
- Meko / conversation_get · 6.4 ms · Read Planner evidence for the next step
- Local / dispatch · 0.189 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 1.72 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 2.97 ms · Dispatcher records decision 4
- Meko / conversation_get · 3.09 ms · Read Dispatcher evidence for the next step

## 5. The same traffic notice arrives again

R04 / roads / reported 2027-01-12T07:05:00+09:00 / received 2027-01-12T07:06:00+09:00

Input {"travel":85} on 2027-01-12

Keep · 08:40 → 08:40

This is the identical notice again. Its first delivery already counted. No second alert.

**Intake** This is the identical notice again. Its first delivery already counted.

**Planner** Flight target 10:05. Desk target 10:05. Arrive by 10:05 after a 85 min drive.

**Dispatcher** This is the identical notice again. Its first delivery already counted. No second alert.

- Meko / conversation_get · 3.67 ms · Read last completed reminder from Meko
- Local / verify · 0.203 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 2.17 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 1.81 ms · Intake records decision 5
- Meko / conversation_get · 1.81 ms · Read Intake evidence for the next step
- Meko / memory_search · 22.41 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 22.86 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.273 ms · Calculate both arrival deadlines
- Meko / conversation_get · 3.5 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 3.37 ms · Planner records decision 5
- Meko / conversation_get · 4.01 ms · Read Planner evidence for the next step
- Local / dispatch · 0.301 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 3.58 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 2.39 ms · Dispatcher records decision 5
- Meko / conversation_get · 4.69 ms · Read Dispatcher evidence for the next step

## 6. An old forecast resurfaces

R05 / roads / reported 2027-01-12T07:04:00+09:00 / received 2027-01-12T07:08:00+09:00

Input {"travel":47} on 2027-01-12

Keep · 08:40 → 08:40

A newer or equally recent report already sets this field. No second alert.

**Intake** A newer or equally recent report already sets this field.

**Planner** Flight target 10:05. Desk target 10:05. Arrive by 10:05 after a 85 min drive.

**Dispatcher** A newer or equally recent report already sets this field. No second alert.

- Meko / conversation_get · 2.51 ms · Read last completed reminder from Meko
- Local / verify · 0.059 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 1.58 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 3.59 ms · Intake records decision 6
- Meko / conversation_get · 3.29 ms · Read Intake evidence for the next step
- Meko / memory_search · 21.56 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 28.24 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.035 ms · Calculate both arrival deadlines
- Meko / conversation_get · 2.86 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 2.13 ms · Planner records decision 6
- Meko / conversation_get · 1.83 ms · Read Planner evidence for the next step
- Local / dispatch · 0.04 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 12.82 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 3.09 ms · Dispatcher records decision 6
- Meko / conversation_get · 2.94 ms · Read Dispatcher evidence for the next step

## 7. Another date, same flight number

R06 / airline / reported 2027-01-12T07:09:00+09:00 / received 2027-01-12T07:09:00+09:00

Input {"departure":"2027-01-12T14:00:00+09:00"} on 2027-01-13

Keep · 08:40 → 08:40

This notice belongs to another trip. Both the flight number and date must match. No second alert.

**Intake** This notice belongs to another trip. Both the flight number and date must match.

**Planner** Flight target 10:05. Desk target 10:05. Arrive by 10:05 after a 85 min drive.

**Dispatcher** This notice belongs to another trip. Both the flight number and date must match. No second alert.

- Meko / conversation_get · 2.84 ms · Read last completed reminder from Meko
- Local / verify · 0.015 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 3.28 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 1.67 ms · Intake records decision 7
- Meko / conversation_get · 1.6 ms · Read Intake evidence for the next step
- Meko / memory_search · 28.12 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 33.07 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.061 ms · Calculate both arrival deadlines
- Meko / conversation_get · 3.22 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 2.6 ms · Planner records decision 7
- Meko / conversation_get · 8.66 ms · Read Planner evidence for the next step
- Local / dispatch · 0.175 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 2.92 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 3.41 ms · Dispatcher records decision 7
- Meko / conversation_get · 2.55 ms · Read Dispatcher evidence for the next step

## 8. Someone posts a gate rumour

R07 / social / reported 2027-01-12T07:10:00+09:00 / received 2027-01-12T07:10:00+09:00

Input {"departure":"2027-01-12T16:10:00+09:00"} on 2027-01-12

Keep · 08:40 → 08:40

The source cannot change this field. Only a verified feed can move this reminder. No second alert.

**Intake** The source cannot change this field. Only a verified feed can move this reminder.

**Planner** Flight target 10:05. Desk target 10:05. Arrive by 10:05 after a 85 min drive.

**Dispatcher** The source cannot change this field. Only a verified feed can move this reminder. No second alert.

- Meko / conversation_get · 3.72 ms · Read last completed reminder from Meko
- Local / verify · 0.022 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 3.26 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 4.03 ms · Intake records decision 8
- Meko / conversation_get · 4.75 ms · Read Intake evidence for the next step
- Meko / memory_search · 28.26 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 30.78 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.063 ms · Calculate both arrival deadlines
- Meko / conversation_get · 2.98 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 2.97 ms · Planner records decision 8
- Meko / conversation_get · 11.82 ms · Read Planner evidence for the next step
- Local / dispatch · 0.048 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 3.56 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 3.11 ms · Dispatcher records decision 8
- Meko / conversation_get · 5.9 ms · Read Dispatcher evidence for the next step

## 9. Part of the delay is recovered

R08 / airline / reported 2027-01-12T07:12:00+09:00 / received 2027-01-12T07:12:00+09:00

Input {"departure":"2027-01-12T12:45:00+09:00"} on 2027-01-12

Move earlier · 08:40 → 08:20

The three-hour buffer puts arrival at 09:45. Allow 85 minutes for the drive. Replace the previous reminder. 20 min earlier.

**Intake** The airline report matches the trip and date. It was 0 min old on receipt.

**Planner** Flight target 09:45. Desk target 10:05. Arrive by 09:45 after a 85 min drive.

**Dispatcher** The three-hour buffer puts arrival at 09:45. Allow 85 minutes for the drive. Replace the previous reminder. 20 min earlier.

- Meko / conversation_get · 5.67 ms · Read last completed reminder from Meko
- Local / verify · 0.043 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 2.56 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 1.64 ms · Intake records decision 9
- Meko / conversation_get · 3.85 ms · Read Intake evidence for the next step
- Meko / memory_search · 20.13 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 34.11 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.074 ms · Calculate both arrival deadlines
- Meko / conversation_get · 4.93 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 3.27 ms · Planner records decision 9
- Meko / conversation_get · 6.11 ms · Read Planner evidence for the next step
- Local / dispatch · 0.311 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 6.01 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 2.87 ms · Dispatcher records decision 9
- Meko / conversation_get · 8.01 ms · Read Dispatcher evidence for the next step

## 10. A new desk notice has expired

R09 / airport / reported 2027-01-12T06:51:00+09:00 / received 2027-01-12T07:13:00+09:00

Input {"cutoff":"2027-01-12T09:10:00+09:00"} on 2027-01-12

Keep · 08:20 → 08:20

This notice was already 22 minutes old. The limit is 15 minutes. No second alert.

**Intake** This notice was already 22 minutes old. The limit is 15 minutes.

**Planner** Flight target 09:45. Desk target 10:05. Arrive by 09:45 after a 85 min drive.

**Dispatcher** This notice was already 22 minutes old. The limit is 15 minutes. No second alert.

- Meko / conversation_get · 6.78 ms · Read last completed reminder from Meko
- Local / verify · 0.035 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 2.98 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 2.19 ms · Intake records decision 10
- Meko / conversation_get · 5.34 ms · Read Intake evidence for the next step
- Meko / memory_search · 26.5 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 39.76 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.037 ms · Calculate both arrival deadlines
- Meko / conversation_get · 5.61 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 6.38 ms · Planner records decision 10
- Meko / conversation_get · 6.75 ms · Read Planner evidence for the next step
- Local / dispatch · 0.04 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 7.45 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 3.66 ms · Dispatcher records decision 10
- Meko / conversation_get · 3.67 ms · Read Dispatcher evidence for the next step

## 11. The drive gets shorter

R10 / roads / reported 2027-01-12T07:14:00+09:00 / received 2027-01-12T07:14:00+09:00

Input {"travel":55} on 2027-01-12

Move later · 08:20 → 08:50

The three-hour buffer puts arrival at 09:45. Allow 55 minutes for the drive. Replace the previous reminder. 30 min later.

**Intake** The roads report matches the trip and date. It was 0 min old on receipt.

**Planner** Flight target 09:45. Desk target 10:05. Arrive by 09:45 after a 55 min drive.

**Dispatcher** The three-hour buffer puts arrival at 09:45. Allow 55 minutes for the drive. Replace the previous reminder. 30 min later.

- Meko / conversation_get · 3.16 ms · Read last completed reminder from Meko
- Local / verify · 0.02 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 1.69 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 1.65 ms · Intake records decision 11
- Meko / conversation_get · 3.02 ms · Read Intake evidence for the next step
- Meko / memory_search · 25.71 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 18.44 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.049 ms · Calculate both arrival deadlines
- Meko / conversation_get · 2.46 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 1.46 ms · Planner records decision 11
- Meko / conversation_get · 3.16 ms · Read Planner evidence for the next step
- Local / dispatch · 0.256 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 5.57 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 1.65 ms · Dispatcher records decision 11
- Meko / conversation_get · 2.73 ms · Read Dispatcher evidence for the next step

## 12. The desk will close earlier

R11 / airport / reported 2027-01-12T07:15:00+09:00 / received 2027-01-12T07:15:00+09:00

Input {"cutoff":"2027-01-12T09:40:00+09:00"} on 2027-01-12

Move earlier · 08:50 → 08:35

Check-in still needs you there by 09:30. Allow 55 minutes for the drive. Replace the previous reminder. 15 min earlier.

**Intake** The airport report matches the trip and date. It was 0 min old on receipt.

**Planner** Flight target 09:45. Desk target 09:30. Arrive by 09:30 after a 55 min drive.

**Dispatcher** Check-in still needs you there by 09:30. Allow 55 minutes for the drive. Replace the previous reminder. 15 min earlier.

- Meko / conversation_get · 5.76 ms · Read last completed reminder from Meko
- Local / verify · 0.045 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 2.84 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 1.29 ms · Intake records decision 12
- Meko / conversation_get · 1.83 ms · Read Intake evidence for the next step
- Meko / memory_search · 24.25 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 17.33 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.062 ms · Calculate both arrival deadlines
- Meko / conversation_get · 4.08 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 2.05 ms · Planner records decision 12
- Meko / conversation_get · 8.1 ms · Read Planner evidence for the next step
- Local / dispatch · 0.192 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 4.26 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 2.07 ms · Dispatcher records decision 12
- Meko / conversation_get · 5.59 ms · Read Dispatcher evidence for the next step

## 13. No new desk deadline supplied

R12 / airport / reported 2027-01-12T07:16:00+09:00 / received 2027-01-12T07:16:00+09:00

Input {"cutoff":null} on 2027-01-12

Keep · 08:35 → 08:35

The update contains no usable value. Keep the last verified one. No second alert.

**Intake** The update contains no usable value. Keep the last verified one.

**Planner** Flight target 09:45. Desk target 09:30. Arrive by 09:30 after a 55 min drive.

**Dispatcher** The update contains no usable value. Keep the last verified one. No second alert.

- Meko / conversation_get · 3.59 ms · Read last completed reminder from Meko
- Local / verify · 0.02 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 3.51 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 2.46 ms · Intake records decision 13
- Meko / conversation_get · 2.25 ms · Read Intake evidence for the next step
- Meko / memory_search · 25.12 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 21.57 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.042 ms · Calculate both arrival deadlines
- Meko / conversation_get · 3.64 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 3.39 ms · Planner records decision 13
- Meko / conversation_get · 5.3 ms · Read Planner evidence for the next step
- Local / dispatch · 0.074 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 4.06 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 1.62 ms · Dispatcher records decision 13
- Meko / conversation_get · 3.21 ms · Read Dispatcher evidence for the next step

## 14. A closure makes leaving urgent

R13 / roads / reported 2027-01-12T07:17:00+09:00 / received 2027-01-12T07:17:00+09:00

Input {"travel":140} on 2027-01-12

Leave now · 08:35 → —

The safe departure time was 07:10. It has passed. Leave now. One immediate alert replaces the scheduled reminder.

**Intake** The roads report matches the trip and date. It was 0 min old on receipt.

**Planner** Flight target 09:45. Desk target 09:30. Arrive by 09:30 after a 140 min drive.

**Dispatcher** The safe departure time was 07:10. It has passed. Leave now. One immediate alert replaces the scheduled reminder.

- Meko / conversation_get · 4.51 ms · Read last completed reminder from Meko
- Local / verify · 0.023 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 3.33 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 2.62 ms · Intake records decision 14
- Meko / conversation_get · 3.1 ms · Read Intake evidence for the next step
- Meko / memory_search · 28.22 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 16.67 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.082 ms · Calculate both arrival deadlines
- Meko / conversation_get · 3.96 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 2.55 ms · Planner records decision 14
- Meko / conversation_get · 4.22 ms · Read Planner evidence for the next step
- Local / dispatch · 0.263 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 5.42 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 2.89 ms · Dispatcher records decision 14
- Meko / conversation_get · 4.75 ms · Read Dispatcher evidence for the next step

## 15. The closure continues

R14 / roads / reported 2027-01-12T07:18:00+09:00 / received 2027-01-12T07:18:00+09:00

Input {"travel":143} on 2027-01-12

Keep · — → —

The safe departure time was 07:07. The immediate alert was already sent. No second alert.

**Intake** The roads report matches the trip and date. It was 0 min old on receipt.

**Planner** Flight target 09:45. Desk target 09:30. Arrive by 09:30 after a 143 min drive.

**Dispatcher** The safe departure time was 07:07. The immediate alert was already sent. No second alert.

- Meko / conversation_get · 5.01 ms · Read last completed reminder from Meko
- Local / verify · 0.043 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 2.89 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 1.16 ms · Intake records decision 15
- Meko / conversation_get · 2.63 ms · Read Intake evidence for the next step
- Meko / memory_search · 23.15 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 22.25 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.054 ms · Calculate both arrival deadlines
- Meko / conversation_get · 3.95 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 3.94 ms · Planner records decision 15
- Meko / conversation_get · 3.56 ms · Read Planner evidence for the next step
- Local / dispatch · 0.181 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 4.29 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 3.11 ms · Dispatcher records decision 15
- Meko / conversation_get · 5.54 ms · Read Dispatcher evidence for the next step

## 16. The airline cancels the flight

R15 / airline / reported 2027-01-12T07:19:00+09:00 / received 2027-01-12T07:19:00+09:00

Input {"cancelled":true} on 2027-01-12

Cancel · — → —

The airline cancelled the flight. Retire the reminder and send one cancellation notice. Cancellation sent once to the simulator.

**Intake** The airline report matches the trip and date. It was 0 min old on receipt.

**Planner** The service is cancelled. No arrival target remains.

**Dispatcher** The airline cancelled the flight. Retire the reminder and send one cancellation notice. Cancellation sent once to the simulator.

- Meko / conversation_get · 5.01 ms · Read last completed reminder from Meko
- Local / verify · 0.038 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 2.67 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 1.58 ms · Intake records decision 16
- Meko / conversation_get · 4.22 ms · Read Intake evidence for the next step
- Meko / memory_search · 32.96 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 35.89 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.067 ms · Calculate both arrival deadlines
- Meko / conversation_get · 4.59 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 2.2 ms · Planner records decision 16
- Meko / conversation_get · 11.62 ms · Read Planner evidence for the next step
- Local / dispatch · 0.032 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 4.98 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 2.7 ms · Dispatcher records decision 16
- Meko / conversation_get · 5.85 ms · Read Dispatcher evidence for the next step

## 17. A late road update comes in

R16 / roads / reported 2027-01-12T07:20:00+09:00 / received 2027-01-12T07:20:00+09:00

Input {"travel":50} on 2027-01-12

Keep · — → —

This trip is cancelled. A traffic update cannot restart it. No second alert.

**Intake** This trip is cancelled. A traffic update cannot restart it.

**Planner** The service is cancelled. No arrival target remains.

**Dispatcher** This trip is cancelled. A traffic update cannot restart it. No second alert.

- Meko / conversation_get · 5.25 ms · Read last completed reminder from Meko
- Local / verify · 0.013 ms · Validate source, date, time and duplicate ID
- Meko / conversation_get · 2.5 ms · Intake checks for an existing turn
- Meko / conversation_add_message · 2.81 ms · Intake records decision 17
- Meko / conversation_get · 154.9 ms · Read Intake evidence for the next step
- Meko / memory_search · 54.71 ms · Recall the buffer shared by Intake
- Meko / knowledgebase_search · 64.54 ms · Verify the earlier arrival rule against the policy
- Local / schedule · 0.037 ms · Calculate both arrival deadlines
- Meko / conversation_get · 4.78 ms · Planner checks for an existing turn
- Meko / conversation_add_message · 2.91 ms · Planner records decision 17
- Meko / conversation_get · 9.12 ms · Read Planner evidence for the next step
- Local / dispatch · 0.046 ms · Choose the next reminder or suppress a duplicate
- Meko / conversation_get · 7.34 ms · Dispatcher checks for an existing turn
- Meko / conversation_add_message · 2.29 ms · Dispatcher records decision 17
- Meko / conversation_get · 5.28 ms · Read Dispatcher evidence for the next step

