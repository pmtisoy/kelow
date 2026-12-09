# Business scorecard paths

The first question has no preselected answer. Ad URL pain parameters do not choose a path. A visitor explicitly selects a pain point, then enters their name, business and industry. Industry changes the vocabulary; the pain point changes the diagnostic order. No campaign-to-path assumptions are configured.

Each route contains the opening pain question plus the same 14 diagnostics, followed by four unscored profile questions (goal, team size, current tools and timing), then contact details and results. The selected pain point is unscored and does not force the recommendation. This version branches on the opening choice; subsequent answers affect the score and recommendation rather than generating additional branches.

All diagnostics retain stable question IDs regardless of their display position. Existing progress is migrated by question identity; the score and tied recommendations are independent of display order. The enquiry records the selected path, route version, question order and answer positions in the existing JSON columns.

## Not enough qualified leads

We'll start with lead quality, response speed, follow-up and repeat business, then check the rest of the operation.

1. How do you know which leads are worth chasing? (`q9`)
2. How fast do you answer a new enquiry? (`q2`)
3. When a lead goes quiet, what happens? (`q3`)
4. What happens after a job is finished? (`q8`)
5. How long does a quote take to get out? (`q4`)
6. How do you invoice and collect payment? (`q10`)
7. Do you know which jobs actually make money? (`q11`)
8. Do you know this month's numbers right now? (`q7`)
9. How do you schedule jobs and team? (`q5`)
10. How many hours a week go to admin? (`q6`)
11. How much of your paperwork is still manual? (`q14`)
12. If your main computer died tomorrow, what would you lose? (`q12`)
13. How do you find and vet new hires? (`q13`)
14. If a key person left tomorrow, what breaks? (`q15`)

## Missed calls or slow replies

We'll start with response speed, scheduling, follow-up and manual handoffs, then check the wider business.

1. How fast do you answer a new enquiry? (`q2`)
2. How do you schedule jobs and team? (`q5`)
3. When a lead goes quiet, what happens? (`q3`)
4. How much of your paperwork is still manual? (`q14`)
5. How many hours a week go to admin? (`q6`)
6. How do you know which leads are worth chasing? (`q9`)
7. How long does a quote take to get out? (`q4`)
8. How do you invoice and collect payment? (`q10`)
9. What happens after a job is finished? (`q8`)
10. Do you know this month's numbers right now? (`q7`)
11. Do you know which jobs actually make money? (`q11`)
12. If your main computer died tomorrow, what would you lose? (`q12`)
13. How do you find and vet new hires? (`q13`)
14. If a key person left tomorrow, what breaks? (`q15`)

## Follow-up falls through

We'll start with quiet leads, quote timing, lead tracking and customer follow-up, then check the wider business.

1. When a lead goes quiet, what happens? (`q3`)
2. How long does a quote take to get out? (`q4`)
3. How do you know which leads are worth chasing? (`q9`)
4. What happens after a job is finished? (`q8`)
5. How fast do you answer a new enquiry? (`q2`)
6. How do you invoice and collect payment? (`q10`)
7. How do you schedule jobs and team? (`q5`)
8. How many hours a week go to admin? (`q6`)
9. How much of your paperwork is still manual? (`q14`)
10. Do you know this month's numbers right now? (`q7`)
11. Do you know which jobs actually make money? (`q11`)
12. If your main computer died tomorrow, what would you lose? (`q12`)
13. How do you find and vet new hires? (`q13`)
14. If a key person left tomorrow, what breaks? (`q15`)

## Quoting takes too long

We'll start with quote timing, paperwork, job margins and follow-up, then check the wider business.

1. How long does a quote take to get out? (`q4`)
2. How much of your paperwork is still manual? (`q14`)
3. Do you know which jobs actually make money? (`q11`)
4. When a lead goes quiet, what happens? (`q3`)
5. How many hours a week go to admin? (`q6`)
6. How do you invoice and collect payment? (`q10`)
7. How fast do you answer a new enquiry? (`q2`)
8. How do you know which leads are worth chasing? (`q9`)
9. How do you schedule jobs and team? (`q5`)
10. Do you know this month's numbers right now? (`q7`)
11. What happens after a job is finished? (`q8`)
12. If your main computer died tomorrow, what would you lose? (`q12`)
13. How do you find and vet new hires? (`q13`)
14. If a key person left tomorrow, what breaks? (`q15`)

## Drowning in admin

We'll start with admin time, paperwork, scheduling and dependence on key people, then check the wider business.

1. How many hours a week go to admin? (`q6`)
2. How much of your paperwork is still manual? (`q14`)
3. How do you schedule jobs and team? (`q5`)
4. If a key person left tomorrow, what breaks? (`q15`)
5. Do you know this month's numbers right now? (`q7`)
6. Do you know which jobs actually make money? (`q11`)
7. How do you invoice and collect payment? (`q10`)
8. How fast do you answer a new enquiry? (`q2`)
9. When a lead goes quiet, what happens? (`q3`)
10. How long does a quote take to get out? (`q4`)
11. How do you know which leads are worth chasing? (`q9`)
12. What happens after a job is finished? (`q8`)
13. If your main computer died tomorrow, what would you lose? (`q12`)
14. How do you find and vet new hires? (`q13`)

## Slow payers / cash flow

We'll start with invoicing, job margins, quote timing and financial visibility, then check the wider business.

1. How do you invoice and collect payment? (`q10`)
2. Do you know which jobs actually make money? (`q11`)
3. How long does a quote take to get out? (`q4`)
4. Do you know this month's numbers right now? (`q7`)
5. When a lead goes quiet, what happens? (`q3`)
6. How fast do you answer a new enquiry? (`q2`)
7. How do you know which leads are worth chasing? (`q9`)
8. How do you schedule jobs and team? (`q5`)
9. How many hours a week go to admin? (`q6`)
10. How much of your paperwork is still manual? (`q14`)
11. What happens after a job is finished? (`q8`)
12. If your main computer died tomorrow, what would you lose? (`q12`)
13. How do you find and vet new hires? (`q13`)
14. If a key person left tomorrow, what breaks? (`q15`)

## I'm not sure — show me

We'll check the business from first enquiry through delivery, payment and continuity to find the strongest signal.

1. How fast do you answer a new enquiry? (`q2`)
2. When a lead goes quiet, what happens? (`q3`)
3. How long does a quote take to get out? (`q4`)
4. How do you schedule jobs and team? (`q5`)
5. How many hours a week go to admin? (`q6`)
6. Do you know this month's numbers right now? (`q7`)
7. What happens after a job is finished? (`q8`)
8. How do you know which leads are worth chasing? (`q9`)
9. How do you invoice and collect payment? (`q10`)
10. Do you know which jobs actually make money? (`q11`)
11. If your main computer died tomorrow, what would you lose? (`q12`)
12. How do you find and vet new hires? (`q13`)
13. How much of your paperwork is still manual? (`q14`)
14. If a key person left tomorrow, what breaks? (`q15`)

