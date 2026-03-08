# PhysioAI Database Schema

## Patients
- id: INTEGER PRIMARY KEY
- name: TEXT
- email: TEXT UNIQUE
- created_at: DATETIME DEFAULT CURRENT_TIMESTAMP

## Assessments
- id: INTEGER PRIMARY KEY
- patient_id: INTEGER
- symptoms: TEXT
- diagnosis: TEXT
- exercise_plan: TEXT (JSON)
- status: TEXT (pending, reviewed, completed)
- video_url: TEXT
- created_at: DATETIME DEFAULT CURRENT_TIMESTAMP

## Progress
- id: INTEGER PRIMARY KEY
- patient_id: INTEGER
- date: DATE
- pain_level: INTEGER (1-10)
- mobility_score: INTEGER (1-10)
- completed_exercises: TEXT (JSON)
- notes: TEXT
