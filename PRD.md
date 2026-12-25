# Daymark --- Product Requirements & Technical Blueprint

**Document type:** Product Requirements Document (PRD) and
implementation blueprint\
**Product name:** Daymark (working name)\
**Status:** Planning baseline\
**Initial audience:** One personal user\
**Future direction:** Multi-user personal life-management product\
**Initial deployment:** Online web application\
**Document purpose:** Define what will be built, how it should behave,
how it will be structured, and the recommended implementation sequence.

------------------------------------------------------------------------

## 1. Product overview

### 1.1 Product vision

Daymark is a personal Life OS: one private, connected application for
planning everyday activities and tracking progress across personal
goals, habits, finances, career, learning, health and wellbeing.

It should make it easier to answer:

-   What do I need to do today?
-   What deadlines and events are coming up?
-   Am I making progress on the things that matter?
-   How are my finances progressing?
-   What am I learning and how are my skills developing?
-   How have my health and habits changed over time?
-   What went well this week, and what should I improve?

Daymark is not intended to become a complex project-management suite or
a collection of unrelated trackers. Its value comes from a focused
experience and useful connections between modules.

### 1.2 Product goals

1.  Bring the user's core personal-management activities into one
    application.
2.  Make daily and weekly planning straightforward.
3.  Track goals, habits and progress over time.
4.  Provide useful personal-finance and financial-independence views.
5.  Organise career development and job-search activity.
6.  Record learning progress without imposing daily study targets.
7.  Track selected health measurements without turning the product into
    a medical or workout application.
8.  Support private journaling and mood history.
9.  Produce a meaningful weekly review.
10. Build the technical foundation so registration and multiple users
    can be added later without redesigning the data model.

### 1.3 Product principles

-   **Useful over feature-heavy:** Do not add features simply because
    other planner apps have them.
-   **Low-friction data entry:** Common actions should be quick to
    record.
-   **Connected, not coupled:** Modules can update related progress, but
    each module should remain understandable and usable on its own.
-   **Historical records matter:** Preserve past salaries, measurements,
    completions and financial snapshots.
-   **Private by default:** Every user's records must be protected by
    user-level access controls.
-   **Responsive from the start:** Design for desktop and mobile, not
    desktop alone.
-   **Honest analytics:** Scores and projections must explain what they
    measure and must not imply false precision.

------------------------------------------------------------------------

## 2. Scope

### 2.1 Included in the planned product

1.  Dashboard
2.  Calendar and scheduling
3.  Task management
4.  Habit tracking
5.  Goals and milestones
6.  Personal finance
7.  Financial independence calculator
8.  Career and employment tracking
9.  Job application and interview tracking
10. Learning and technology tracking
11. Health measurements and activity records
12. Journal and mood tracking
13. Weekly review and productivity score
14. In-app notifications
15. Global search
16. User preferences, themes and data export
17. Authentication and multi-user-ready data isolation

### 2.2 Explicitly excluded from the initial product

Do not build these in the initial scope:

-   Book or reading tracker.
-   Gym exercise programming, sets, reps or workout-plan builder.
-   Calorie tracking.
-   Water-intake tracking.
-   Sleep analytics.
-   Bank account aggregation or automatic bank synchronization.
-   Bank-account and payment-method management.
-   Credit-card transaction integration.
-   Google Calendar synchronization.
-   External wearable integrations.
-   Full project-management boards for personal projects.
-   Mandatory daily learning targets.
-   Offline-first functionality.
-   AI daily assistant or AI task planning.
-   Public registration and public-facing multi-user onboarding.
-   Subscription, billing or monetisation features.

These exclusions can be reconsidered after the core product has been
used and evaluated.

------------------------------------------------------------------------

## 3. Users, access and account model

### 3.1 Initial use

The first release is for one personal user. The application should
require login, but public registration should remain disabled initially.

### 3.2 Future multi-user readiness

Build the database and application around user ownership from the
beginning:

-   Every personal record must be associated with a `user_id`.
-   Use Supabase Authentication for identity.
-   Use Row Level Security (RLS) on every user-owned table.
-   A signed-in user must only be able to read or change their own
    records.
-   Do not hardcode personal information or a permanent user ID into
    application logic.
-   Keep profile and preference data user-specific.
-   Avoid assumptions that only one profile can ever exist.

When the product is ready for other people, registration can be enabled
and onboarding can be added without replacing the core data model.

### 3.3 Authentication requirements

Initial requirements:

-   Sign in and sign out.
-   Protected application routes.
-   Persistent authenticated session.
-   Profile record associated with the authenticated user.
-   Secure server-side access to privileged operations.
-   Clear unauthenticated and session-expired states.

Registration, password-reset flows and public onboarding should be added
when preparing the multi-user release, unless needed earlier for account
recovery.

------------------------------------------------------------------------

## 4. Application information architecture

### 4.1 Primary navigation

Use a responsive navigation system:

-   **Desktop:** Persistent or collapsible left sidebar.
-   **Mobile:** Bottom navigation for primary destinations, with
    secondary pages accessible through a menu or More section.
-   **Global utilities:** Search, notifications, theme and
    profile/settings access.

Recommended navigation:

``` text
DAYMARK
│
├── Dashboard
│
├── PLANNING
│   ├── Calendar
│   ├── Tasks
│   ├── Habits
│   └── Goals
│
├── PERSONAL
│   ├── Finance
│   │   ├── Overview
│   │   ├── Income
│   │   ├── Expenses
│   │   ├── Monthly Budgets
│   │   ├── Emergency Fund
│   │   ├── Savings Goals
│   │   └── Financial Independence
│   │
│   ├── Career
│   │   ├── Overview
│   │   ├── Employment History
│   │   ├── Appraisals
│   │   ├── Job Applications
│   │   └── Interviews
│   │
│   ├── Learning
│   │   ├── Overview
│   │   ├── Technologies
│   │   └── Learning Topics
│   │
│   ├── Health
│   │   ├── Overview
│   │   ├── Weight
│   │   ├── Steps and Activity
│   │   └── Body Measurements
│   │
│   └── Journal
│       ├── Journal Calendar
│       └── Entries
│
├── REPORTS
│   └── Weekly Review
│
└── SETTINGS
    ├── Profile
    ├── Appearance
    ├── Notifications
    └── Data and Backup
```

The exact mobile navigation can be adjusted during UI design, but the
underlying destinations should remain consistent.

### 4.2 Global application shell

The shared application shell should provide:

-   Sidebar or mobile navigation.
-   Page title and optional description.
-   Breadcrumbs where useful.
-   Global search.
-   Notification centre.
-   Theme switcher.
-   User/profile menu.
-   Consistent page spacing and content width.
-   Responsive loading, empty and error states.

------------------------------------------------------------------------

## 5. Functional requirements by module

## 5.1 Dashboard

### Purpose

Provide a clear snapshot of the user's day and overall progress. It
should be useful at a glance and should not become a wall of charts.

### Main content

-   Greeting and current date.
-   Today's schedule and time blocks.
-   Today's tasks.
-   Overdue tasks.
-   Upcoming deadlines and events.
-   Habit completion for the day.
-   Active goals and milestone progress.
-   Monthly finance summary.
-   Career and learning highlights.
-   Latest health measurement and trend.
-   Weekly productivity score and link to the weekly review.

### Quick actions

Provide shortcuts to:

-   Add a task.
-   Add a calendar event or time block.
-   Log a habit.
-   Add an expense or income record.
-   Update weight or steps.
-   Add a journal entry.
-   Record a learning topic as completed.

### Behaviour

-   Dashboard data should come from the relevant module records rather
    than duplicate independent data.
-   Overdue tasks should be clearly highlighted.
-   Completed tasks should remain distinguishable from pending tasks.
-   Empty states should explain how to add the first record.
-   The dashboard should not require the user to fill every module to
    remain useful.
-   The user has chosen a fixed dashboard rather than a customisable
    widget layout.

------------------------------------------------------------------------

## 5.2 Calendar and scheduling

### Purpose

Show tasks, events, time blocks and relevant dated records in one
calendar.

### Views

-   Day view.
-   Week view.
-   Month view.

### Calendar items

-   Tasks with start and due dates.
-   Multi-day tasks and deadlines.
-   User-created events.
-   Time blocks.
-   Recurring task occurrences.
-   Journal-entry indicators or links.

### Requirements

-   Create, edit and delete events.
-   Create and edit time blocks.
-   Navigate between dates and months.
-   Select a date to see its scheduled items.
-   Open a task from its calendar item.
-   Display completed tasks in a visually different style rather than
    hiding them.
-   Display overdue and upcoming items clearly.
-   Support all-day events where relevant.
-   Use the user's configured timezone consistently.

### Boundaries

-   This is an internal planner calendar.
-   Do not implement Google Calendar synchronization in the initial
    release.
-   Calendar items should link to their source records; avoid
    maintaining duplicate task data inside the calendar.

------------------------------------------------------------------------

## 5.3 Task management

### Purpose

Allow the user to capture tasks when needed, set deadlines and track
completion. The user does not want to be forced to create a full task
list every day.

### Task fields

-   Title.
-   Description or notes.
-   Category.
-   Priority.
-   Status.
-   Start date.
-   Due date.
-   Optional start and end time.
-   Optional recurrence rule.
-   Optional linked goal or milestone.
-   Created date.
-   Completed date.

### Statuses

Recommended initial statuses:

-   Not started.
-   In progress.
-   Completed.
-   Cancelled.

Overdue should be calculated from the due date and status, not stored as
a separate permanent status.

### Priorities

-   Low.
-   Medium.
-   High.
-   Urgent.

### Multi-day deadlines

A task may have a start date and a due date several days later. It
should appear across the relevant calendar range or be represented
clearly in the calendar, while remaining one task record.

### Subtasks

Support optional subtasks for breaking a task into smaller actions.

Example:

``` text
Prepare for a Python interview
├── Revise Python fundamentals
├── Practise OOP
├── Review Django concepts
└── Practise coding questions
```

Subtasks should belong to one parent task. The parent task's completion
state should not silently change just because a subtask changes; define
and implement a clear completion rule in the UI.

### Recurring tasks

Recurring tasks are for repeatable actions such as bill payments,
monthly reviews or routine administration. Habit tracking remains a
separate module.

The system should generate or schedule occurrences without creating
uncontrolled duplicates. Editing a recurring series should offer a clear
choice between changing one occurrence and changing future occurrences.

### Overdue behaviour

-   Overdue incomplete tasks appear on the dashboard.
-   They should be visible in task lists and calendar views.
-   Completing or cancelling a task removes it from the active overdue
    list.
-   Do not automatically mark tasks complete or move deadlines without
    user action.

------------------------------------------------------------------------

## 5.4 Habit tracking

### Purpose

Track repeated personal behaviours and show consistency over time.

### Habit examples

-   Wake up on time.
-   Exercise or go to the gym.
-   Study or practise a skill.
-   Sleep on time.
-   Avoid unnecessary spending.
-   Complete a personal routine.

### Habit configuration

-   Name.
-   Description (optional).
-   Category.
-   Frequency: daily or selected weekdays.
-   Start date.
-   Optional end date.
-   Active/archived state.
-   Optional linked goal.

### Daily habit log

Each scheduled habit occurrence should support:

-   Completed.
-   Skipped.

A skipped day is intentional and must be distinguishable from a missed
or unrecorded day.

### Statistics

-   Current streak.
-   Best streak.
-   Completion count.
-   Scheduled-day consistency.
-   Weekly and monthly consistency.
-   Historical calendar view.

### Rules

-   Do not count a skipped day as a failure.
-   Do not count skipped days as completed.
-   Define streak behaviour consistently: a skipped scheduled day should
    not break a streak, while an uncompleted scheduled day should.
-   Only scheduled days should be included in the consistency
    denominator.
-   Archived habits should retain their historical logs.

### Difference between habits and recurring tasks

-   **Habits:** Personal behaviours measured for consistency, such as
    exercising or studying.
-   **Recurring tasks:** Repeatable actions with a task outcome, such as
    paying a bill or reviewing a budget.

Keep the modules separate to avoid confusing task completion with habit
consistency.

------------------------------------------------------------------------

## 5.5 Goals and milestones

### Purpose

Track meaningful outcomes across different areas of life.

### Goal categories

-   Career.
-   Financial independence.
-   Fitness and health.
-   Learning.
-   Personal projects.
-   Lifestyle and personal development.
-   Other/custom.

### Goal fields

-   Title.
-   Description.
-   Category.
-   Start date.
-   Target date.
-   Status.
-   Progress.
-   Optional linked tasks, habits or learning records.

### Milestones

A goal can contain multiple milestones. Each milestone should have:

-   Title.
-   Description (optional).
-   Target date (optional).
-   Completion state.
-   Completion date.

### Progress

Support:

-   Manual progress where the goal is not measurable automatically.
-   Milestone-based progress.
-   Linked progress from relevant records where the relationship is
    explicit.

Do not increase goal progress merely because an unrelated task is
completed. The user should understand which activity contributes to
which goal.

### Goal states

-   Not started.
-   In progress.
-   Completed.
-   Paused.
-   Abandoned.

Preserve completed and abandoned goals in history.

------------------------------------------------------------------------

## 5.6 Finance

### Purpose

Track personal income, expenses, budgets, emergency-fund progress and
savings goals. The initial finance module is manual-entry based.

### Income

Fields:

-   Amount.
-   Date received.
-   Income source.
-   Optional notes.
-   Optional recurring indicator.

Support salary and other income sources. Preserve historical income
entries so monthly summaries remain accurate.

### Expenses

Fields:

-   Amount.
-   Date.
-   Category.
-   Description.
-   Optional notes.

The user does not require account, bank, card or payment-method tracking
in the initial version.

### Categories

Provide sensible defaults and allow custom categories. Example defaults:

-   Food.
-   Transport.
-   Shopping.
-   Bills.
-   Health.
-   Education.
-   Entertainment.
-   Personal.
-   Other.

### Monthly budget

-   Set an overall monthly spending budget.
-   Optionally set category-level budgets.
-   Show spent amount, remaining amount and percentage used.
-   Show spending by category.
-   Compare current month with previous months.
-   Clearly distinguish income, expenses and savings.

### Emergency fund

-   Set a target amount.
-   Record the current amount.
-   Show amount remaining and percentage complete.
-   Allow manual updates.
-   Optionally link contributions to savings records, without
    double-counting them as expenses.

### Savings goals

Fields:

-   Goal name.
-   Target amount.
-   Current saved amount.
-   Target date (optional).
-   Notes.
-   Status.

Show progress and the remaining amount.

### Financial summaries

Provide:

-   Monthly income.
-   Monthly expenses.
-   Net difference.
-   Budget usage.
-   Savings-goal progress.
-   Emergency-fund progress.
-   Monthly and historical trends.

### Finance data integrity

-   Do not count transfers between savings goals and general savings as
    new income.
-   Do not double-count a savings contribution as both an expense and a
    separate investment.
-   Clearly define whether a displayed figure is cash savings,
    investments or total assets.
-   Keep financial records editable, with appropriate confirmation for
    destructive actions.

------------------------------------------------------------------------

## 5.7 Financial independence calculator

### Purpose

Estimate the user's financial-independence target and possible timeline
using editable assumptions.

### Inputs

-   Current age.
-   Target FI age.
-   Current monthly expenses.
-   Expected annual expense inflation.
-   Current savings and investments.
-   Expected monthly investment/savings contribution.
-   Assumed annual return.
-   Withdrawal-rate assumption.
-   Optional one-time additions or changes to contributions.

### Outputs

-   Estimated annual expenses at the target date.
-   Estimated FI corpus.
-   Current progress toward the target.
-   Projected corpus over time.
-   Estimated age/year of reaching the target under the selected
    assumptions.
-   Scenario comparisons.

### Data integration

The calculator may use finance-module information to prefill:

-   Recent average monthly expenses.
-   Latest manually entered savings and investment snapshot.
-   Recent contribution amount, if the user records it.

The user must be able to review and override every prefilled value. Do
not assume that all savings are invested or that all income is available
for investment.

### Calculation transparency

-   Show assumptions next to results.
-   Label projections as estimates, not guarantees.
-   Explain the formula and compounding assumptions.
-   Allow conservative, base and optimistic scenarios.
-   Avoid silently changing assumptions when finance records are
    updated.
-   Save calculation snapshots if historical comparison is useful.

------------------------------------------------------------------------

## 5.8 Career management

### Purpose

Maintain a history of employment and appraisals while supporting the
user's job search and interview preparation.

### Employment history

Fields:

-   Company.
-   Job title/designation.
-   Employment type.
-   Start date.
-   End date (optional).
-   Current employment indicator.
-   Work location or mode (optional).
-   Notes.

Allow multiple employment records over time. Only one record should
normally be marked current.

### Appraisals and salary history

Fields:

-   Employment record.
-   Effective date.
-   Previous compensation (where known).
-   New compensation.
-   Optional monthly take-home amount.
-   Change percentage (calculated where possible).
-   Notes.

Never overwrite previous salary information when an appraisal occurs.
Add a new historical record.

### Job applications

Fields:

-   Company.
-   Role.
-   Job URL.
-   Date applied.
-   Application status.
-   Expected compensation (optional).
-   Location/work mode (optional).
-   Notes.
-   Next follow-up date (optional).

Suggested statuses:

-   Interested.
-   Preparing.
-   Applied.
-   Assessment.
-   Interview.
-   Offer.
-   Rejected.
-   Withdrawn.

### Interview records

Allow an application to have multiple interview rounds or records.

Fields:

-   Application.
-   Round/type.
-   Scheduled date.
-   Status.
-   Topics or notes.
-   Outcome.
-   Feedback.

### Career overview

Show:

-   Current employment.
-   Employment timeline.
-   Latest appraisal.
-   Salary progression.
-   Active job applications.
-   Upcoming interviews and follow-ups.
-   Application outcomes.

------------------------------------------------------------------------

## 5.9 Learning management

### Purpose

Track technologies and learning progress without enforcing daily study
targets.

### Technologies

Fields:

-   Technology or skill name.
-   Category.
-   Current proficiency.
-   Status.
-   Notes (optional).

Proficiency levels:

-   Beginner.
-   Intermediate.
-   Advanced.
-   Expert.

The user can update proficiency manually as their ability changes.

### Learning topics

A technology can contain learning topics.

Fields:

-   Topic name.
-   Parent technology.
-   Completion status.
-   Optional notes or resource URL only if later approved.

The confirmed initial requirement is topic completion tracking. Do not
build a complex course platform, lesson editor or mandatory daily target
system.

### Learning overview

Show:

-   Technologies being learned.
-   Proficiency levels.
-   Completed and remaining topics.
-   Overall progress by technology.
-   Recent completions.

------------------------------------------------------------------------

## 5.10 Health tracking

### Purpose

Track selected health and fitness indicators over time without building
a medical record system or gym workout planner.

### Confirmed measurements

-   Weight.
-   Daily steps.
-   Workout/activity record.
-   Body measurements.

### Weight records

-   Date.
-   Weight value.
-   Unit.
-   Optional note.

Show historical chart views and selectable date ranges.

### Steps and activity

Allow manual daily step entries and simple activity records. Do not
require water or calorie logging.

### Body measurements

Allow configurable measurement types and dated values. Preserve history
rather than overwriting previous measurements.

### Health overview

Show:

-   Latest weight.
-   Weight trend.
-   Latest measurements.
-   Step/activity history.
-   Weekly and monthly charts.

### Boundaries

-   Do not provide diagnoses or medical advice.
-   Do not infer health conditions from measurements.
-   No sleep tracking, calorie tracking, water tracking or workout
    set/rep management in the initial scope.

------------------------------------------------------------------------

## 5.11 Journal and mood tracking

### Purpose

Provide a private place for daily reflection and mood recording.

### Journal entry

-   Date.
-   Mood.
-   Reflection text.
-   Accomplishments.
-   Improvement/reflection.
-   Gratitude.
-   Created and updated timestamps.

The reflection prompts should be optional, not mandatory form fields.

Suggested prompts:

1.  How was my day?
2.  What did I accomplish?
3.  What could I improve?
4.  What am I grateful for?

### Journal calendar

-   Display dates with entries.
-   Selecting a date opens its entry.
-   Allow creating or editing an entry for a date.
-   Show mood indicators in the calendar.
-   Allow browsing historical entries.

### Privacy

Journal text is private and separate from other modules. Do not expose
journal text on the general dashboard, global search results, weekly
reports or AI analysis by default.

Weekly reports may show aggregate mood trends only, without revealing
journal content.

------------------------------------------------------------------------

## 5.12 Weekly review and productivity score

### Purpose

Provide a weekly summary of activity and progress across the
application.

### Review contents

-   Tasks completed and outstanding.
-   Habit consistency.
-   Goal and milestone progress.
-   Income and expenses summary.
-   Savings progress.
-   Career activity.
-   Learning topics completed.
-   Health measurement/activity changes.
-   Mood trend summary.
-   Achievements and areas to improve.

### Initial productivity score

Proposed weights:

  Category                Weight
  ------------------- ----------
  Task completion            35%
  Habit consistency          30%
  Goal progress              20%
  Learning progress          10%
  Health activity             5%
  **Total**             **100%**

### Score rules

-   Display the score weekly, not as a daily score.
-   Show the category breakdown so the score is explainable.
-   Skipped habits must not count as failures.
-   Only include categories with sufficient recorded activity.
-   Avoid treating a week with no records as a zero-performance week.
-   Define normalisation rules before implementation so categories with
    different units can be compared fairly.
-   If a category has no eligible data, use a documented approach such
    as excluding it and proportionally rescaling the remaining category
    weights. Clearly show that the score is based on available data.
-   Goal progress should be measured by relevant progress changes or
    completed milestones during the week, not by repeatedly awarding
    points for a goal that is already complete.
-   Health points should be based on recorded activity, not body weight
    or appearance.

The score is a planning indicator, not a measure of personal worth.

### Weekly review lifecycle

-   Create a review for each calendar week.
-   Use a consistent week-start preference.
-   Allow the user to open previous weeks.
-   Store a snapshot of calculated results so historical reports do not
    unexpectedly change.
-   Allow recalculation when the user edits records, with clear
    behaviour.

### AI --- later phase only

After the complete planner is built and used, add AI features for:

-   Weekly performance analysis.
-   Suggestions to improve productivity.

Do not include AI daily planning, AI journaling or broad AI assistant
features in the initial build. Journal content must remain excluded
unless the user explicitly opts in later.

------------------------------------------------------------------------

## 5.13 Notifications

### Initial channel

In-app notifications only.

### Potential notification types

-   Upcoming task deadline.
-   Overdue task.
-   Upcoming calendar event.
-   Habit reminder, if configured.
-   Scheduled recurring task.
-   Interview or follow-up reminder.

### Requirements

-   Notification centre with read/unread state.
-   Link notification to the relevant record.
-   Allow marking notifications as read.
-   Avoid duplicate notifications for the same event.
-   Respect user preferences and timezone.
-   Do not require browser push or email notifications initially.

------------------------------------------------------------------------

## 5.14 Global search

Provide a global search interface across supported modules:

-   Tasks and subtasks.
-   Goals and milestones.
-   Habits.
-   Calendar events.
-   Finance records, subject to safe display rules.
-   Career records and applications.
-   Learning technologies and topics.
-   Health records.
-   Journal entry titles/dates only, unless the user explicitly enables
    searching journal content.

Search results should be grouped by module and link to the relevant
record. Respect RLS and privacy boundaries.

------------------------------------------------------------------------

## 5.15 Settings and data management

### Profile

-   Display name.
-   Email/account information.
-   Timezone.
-   Week-start preference.
-   Date format.
-   Currency preference.

### Appearance

-   Light mode.
-   Dark mode.
-   System preference.

### Notifications

-   Enable/disable supported in-app notification types.
-   Configure reminder preferences where implemented.

### Data and backup

-   Export supported records to CSV.
-   Export a complete user-data archive to JSON.
-   Include clear date ranges and export timestamps where applicable.
-   Provide a safe confirmation step before destructive actions.
-   Explain that export is a user-initiated backup and not a substitute
    for platform/database backups.

------------------------------------------------------------------------

## 6. Cross-module connections

The modules should be connected through explicit relationships, not
hidden side effects.

  -----------------------------------------------------------------------
  Source action                       Related effect
  ----------------------------------- -----------------------------------
  Complete a task linked to a goal    Update the linked milestone or goal
                                      progress where configured

  Complete a habit linked to a goal   Reflect the habit activity in the
                                      relevant goal progress

  Record income or expenses           Update finance summaries and budget
                                      calculations

  Update savings/investment snapshot  Refresh FI calculator inputs after
                                      user review

  Record weight or steps              Update health charts and summaries

  Complete a learning topic           Update progress for its parent
                                      technology

  Complete career                     Update career overview
  application/interview activity      

  Record a journal mood               Update aggregate mood history

  Complete eligible weekly activities Recalculate the weekly review
  -----------------------------------------------------------------------

### Connection rules

-   A record should have one authoritative source.
-   Avoid duplicate records in different modules.
-   Make links visible to the user.
-   Allow unlinking where appropriate.
-   Do not make unrelated activity change a goal automatically.
-   Do not expose private journal content through other modules.
-   Use database transactions or reliable server-side operations when
    one user action must update multiple related records.

------------------------------------------------------------------------

## 7. Data model and database structure

Use PostgreSQL through Supabase. The following is a logical starting
schema; exact columns, indexes, constraints and relationships should be
finalised during implementation.

### 7.1 Core tables

  -----------------------------------------------------------------------
  Table                               Responsibility
  ----------------------------------- -----------------------------------
  `profiles`                          User profile, locale and
                                      preferences

  `tasks`                             Parent task records

  `subtasks`                          Child actions belonging to tasks

  `task_recurrence`                   Recurrence rules for tasks

  `task_occurrences`                  Generated or tracked task
                                      occurrences, if required by the
                                      chosen recurrence implementation

  `calendar_events`                   User-created calendar events

  `time_blocks`                       Scheduled time allocations

  `habits`                            Habit definitions

  `habit_logs`                        Completion and skip records by date

  `goals`                             Personal goals

  `goal_milestones`                   Milestones belonging to goals

  `goal_links`                        Explicit relationships between
                                      goals and tasks, habits or learning
                                      records
  -----------------------------------------------------------------------

### 7.2 Finance tables

  -----------------------------------------------------------------------
  Table                               Responsibility
  ----------------------------------- -----------------------------------
  `income_records`                    Income received

  `expense_categories`                Default and custom expense
                                      categories

  `expense_records`                   Individual expenses

  `budgets`                           Monthly overall or category budgets

  `emergency_fund`                    Emergency-fund target and current
                                      amount, or a goal-based equivalent

  `savings_goals`                     Named savings targets

  `savings_contributions`             Contributions to savings goals

  `financial_snapshots`               Dated totals for cash savings and
                                      investments used by FI projections

  `fi_assumptions`                    User-editable
                                      financial-independence assumptions

  `fi_projection_snapshots`           Saved projection results, if
                                      historical comparison is needed
  -----------------------------------------------------------------------

Avoid maintaining the same financial amount in several tables without a
clear source of truth. Decide whether current savings are derived from
contributions or entered as dated snapshots before implementing the
finance module.

### 7.3 Career tables

  Table                  Responsibility
  ---------------------- ------------------------------------------
  `employment_records`   Current and previous employment
  `appraisal_records`    Historical salary changes and appraisals
  `job_applications`     Job opportunities and application status
  `interview_records`    Interview rounds, dates and outcomes

### 7.4 Learning tables

  -----------------------------------------------------------------------
  Table                               Responsibility
  ----------------------------------- -----------------------------------
  `technologies`                      Skills and technologies

  `learning_topics`                   Topics belonging to a technology

  `learning_topic_logs`               Completion history, if users need
                                      to preserve status changes
  -----------------------------------------------------------------------

### 7.5 Health and journal tables

  Table                 Responsibility
  --------------------- ------------------------------------------
  `health_records`      Dated weight, steps and activity records
  `body_measurements`   Dated configurable body measurements
  `journal_entries`     Private dated journal entries and mood

### 7.6 Reports and notifications

  Table                        Responsibility
  ---------------------------- -----------------------------------------
  `weekly_reviews`             Saved weekly score and summary snapshot
  `notifications`              In-app notification records
  `notification_preferences`   User-specific notification preferences

### 7.7 Common data conventions

For user-owned tables, use:

-   `id`: UUID primary key.
-   `user_id`: UUID referencing the authenticated user/profile.
-   `created_at`: timestamp.
-   `updated_at`: timestamp where records are editable.

Use appropriate:

-   Foreign keys.
-   Unique constraints.
-   Check constraints.
-   Indexes on `user_id`, dates and common filters.
-   Soft deletion or archive flags where historical retention is useful.

Use `timestamptz` for actual timestamps and `date` for date-only
concepts such as a habit log day or journal date. Store and display
timestamps consistently using the user's timezone.

Do not store calculated values as authoritative data if they can be
reliably derived. Save snapshots only when historical reproducibility is
required.

------------------------------------------------------------------------

## 8. Security and privacy

Security is a core requirement, not a final polish task.

### Supabase requirements

-   Enable RLS on all user-owned tables.
-   Add policies for select, insert, update and delete.
-   Policies must verify that the authenticated user owns the row.
-   Ensure child records cannot be attached to another user's parent
    record.
-   Do not expose the Supabase service-role key in browser code.
-   Validate inputs on the server as well as in the UI.
-   Protect privileged server actions.
-   Keep journal content out of public or broadly searchable surfaces.
-   Test access using at least two separate test users before enabling
    registration.

### Privacy requirements

-   No public profiles.
-   No sharing features in the initial release.
-   No third-party analytics containing sensitive personal records.
-   Journal content is private.
-   Financial records are private.
-   Data export is authenticated and user-scoped.

------------------------------------------------------------------------

## 9. Recommended technology stack

  -----------------------------------------------------------------------
  Layer                   Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Framework               Next.js                 Application routing,
                                                  rendering and server
                                                  capabilities

  Language                TypeScript              Type safety

  Styling                 Tailwind CSS            Responsive styling

  UI components           shadcn/ui               Accessible reusable
                                                  components

  Backend/database        Supabase PostgreSQL     Persistent data

  Authentication          Supabase Auth           User identity and
                                                  sessions

  Authorization           Supabase RLS            User-level data
                                                  isolation

  Validation              Zod                     Form and server input
                                                  validation

  Charts                  Recharts                Trends and reports

  Hosting                 Vercel                  Application deployment
  -----------------------------------------------------------------------

### Engineering conventions

-   Use strict TypeScript.
-   Keep database access and business logic out of presentational
    components.
-   Reuse validated form components and common UI patterns.
-   Use server-side validation for mutations.
-   Keep calculations in testable utility or domain modules.
-   Handle loading, empty, success and error states consistently.
-   Use database migrations for schema changes.
-   Keep secrets in environment variables.
-   Maintain development and production environments separately.

------------------------------------------------------------------------

## 10. Design and user experience

### 10.1 Visual direction

The desired interface is:

-   Minimalist.
-   Premium but practical.
-   Calm and distraction-free.
-   Data-rich where useful, not crowded.
-   Consistent across modules.

### 10.2 Themes

Support:

-   Light theme.
-   Dark theme.
-   System theme preference, if straightforward.

### 10.3 Layout

-   Responsive desktop sidebar.
-   Mobile bottom navigation for primary sections.
-   Consistent page headers.
-   Compact, readable cards.
-   Clear data tables and forms.
-   Charts with useful date ranges and labels.
-   Accessible contrast and keyboard navigation.

### 10.4 Interaction principles

-   Quick-add actions should be easy to find.
-   Forms should ask only for information needed for that record.
-   Use sensible defaults.
-   Confirm destructive actions.
-   Support editing without forcing users to recreate records.
-   Show clear empty states.
-   Use toast or inline feedback for successful actions and errors.
-   Avoid excessive animations and gamification.

------------------------------------------------------------------------

## 11. Development phases

Build the application incrementally. Each phase should be usable and
tested before moving on.

### Phase 1 --- Foundation

Build:

-   Next.js and TypeScript project.
-   Tailwind and shadcn/ui setup.
-   Supabase project connection.
-   Authentication and protected routes.
-   Profile/preferences foundation.
-   Responsive application shell.
-   Navigation and theme support.
-   Database migration structure.
-   RLS baseline.

**Completion criteria:** A user can sign in, access the protected
application shell and safely read/write a test record belonging only to
their account.

### Phase 2 --- Planning foundation

Build:

-   Tasks.
-   Subtasks.
-   Priorities and statuses.
-   Start and due dates.
-   Multi-day tasks.
-   Recurring tasks.
-   Calendar events.
-   Time blocks.
-   Day/week/month calendar views.

**Completion criteria:** The user can create, edit, complete and review
tasks and scheduled items across calendar views.

### Phase 3 --- Habits and goals

Build:

-   Habit definitions.
-   Habit frequency.
-   Completion and skip logs.
-   Streak and consistency calculations.
-   Goals and categories.
-   Goal milestones.
-   Explicit links between habits/tasks and goals.

**Completion criteria:** Historical habit records and goal progress
remain correct when records are edited or archived.

### Phase 4 --- Finance

Build:

-   Income.
-   Expenses and categories.
-   Monthly budgets.
-   Emergency fund.
-   Savings goals.
-   Financial overview and charts.
-   Financial snapshots.

**Completion criteria:** Monthly summaries reconcile with the underlying
records and do not double-count savings movements.

### Phase 5 --- Financial independence

Build:

-   Editable assumptions.
-   FI target calculation.
-   Current progress.
-   Projection chart.
-   Scenario comparison.
-   Prefill from finance records with user confirmation.

**Completion criteria:** Calculations are tested with known examples and
assumptions are visible and editable.

### Phase 6 --- Career

Build:

-   Employment history.
-   Appraisals and salary history.
-   Job applications.
-   Application statuses.
-   Interview rounds.
-   Career overview.

**Completion criteria:** Employment and salary history remain preserved
across changes and applications can be tracked from interest to outcome.

### Phase 7 --- Learning

Build:

-   Technologies.
-   Proficiency levels.
-   Learning topics.
-   Completion status.
-   Progress summaries.

**Completion criteria:** Topic completion updates the correct technology
progress without requiring daily targets.

### Phase 8 --- Health

Build:

-   Weight records.
-   Steps.
-   Activity records.
-   Body measurements.
-   Historical charts.

**Completion criteria:** New records preserve history and charts
accurately reflect selected date ranges.

### Phase 9 --- Journal

Build:

-   Daily entries.
-   Mood selection.
-   Optional reflection prompts.
-   Journal calendar.
-   Mood history.

**Completion criteria:** Journal entries are private, date-based and
excluded from general content search and report text.

### Phase 10 --- Dashboard and weekly review

Build/refine:

-   Dashboard summaries.
-   Overdue tasks.
-   Upcoming events.
-   Habit overview.
-   Goal progress.
-   Finance summary.
-   Career and learning highlights.
-   Health summary.
-   Weekly productivity score.
-   Weekly review snapshots.

**Completion criteria:** Dashboard values match source modules and
weekly reports are explainable and historically stable.

### Phase 11 --- Shared utilities and quality

Build:

-   In-app notifications.
-   Global search.
-   Settings.
-   CSV exports.
-   JSON data export.
-   Accessibility and responsive refinements.
-   Error handling and performance improvements.

**Completion criteria:** Common workflows work reliably on desktop and
mobile; exports are complete and user-scoped.

### Phase 12 --- AI enhancements

Only after the core application is complete and has been used:

-   AI weekly performance analysis.
-   AI productivity suggestions.

AI must use only appropriate user-authorised data. Journal content must
remain excluded unless the user explicitly opts in.

### Phase 13 --- Public multi-user release

When ready to turn Daymark into a product:

-   Enable registration.
-   Add onboarding.
-   Add account recovery flows.
-   Add user-facing privacy and terms pages.
-   Test multi-user RLS isolation.
-   Add operational monitoring and abuse protection.
-   Evaluate billing only if a commercial model is later selected.

------------------------------------------------------------------------

## 12. Testing and acceptance strategy

### Functional testing

Test each module's create, read, update and delete/archive behaviour.

### Relationship testing

Verify:

-   Tasks link to the correct goals.
-   Habit logs belong to the correct habit.
-   Learning topics update the correct technology.
-   Appraisals belong to the correct employment record.
-   Calendar items open the correct source record.
-   Weekly reviews use the correct date range.

### Calculation testing

Test:

-   Habit streaks and skipped days.
-   Budget totals and remaining amounts.
-   Savings progress.
-   FI calculations and scenarios.
-   Learning completion percentages.
-   Weekly score normalisation.

### Security testing

Use two test accounts and verify that neither account can read, update
or delete the other's records, including through nested relationships
and server actions.

### Responsive testing

Test:

-   Desktop wide layout.
-   Laptop layout.
-   Tablet layout.
-   Mobile layout.

### Reliability testing

Test:

-   Empty data.
-   Large historical datasets.
-   Invalid form data.
-   Network errors.
-   Expired sessions.
-   Duplicate submissions.
-   Timezone and date-boundary behaviour.

------------------------------------------------------------------------

## 13. Definition of done

A module is not complete merely because its screen looks finished.

A module is considered complete when:

1.  Its agreed functionality is implemented.
2.  Forms validate inputs.
3.  Data persists in Supabase.
4.  RLS policies protect user records.
5.  Loading, empty, success and error states exist.
6.  Desktop and mobile layouts work.
7.  Related modules update correctly.
8.  Historical records behave as expected.
9.  Important calculations have tests.
10. The workflow has been manually tested end to end.

------------------------------------------------------------------------

## 14. Product decisions to preserve

These decisions were confirmed during planning and should not be changed
casually:

-   The planner covers career, financial independence, fitness/health,
    personal development, learning and general life management.
-   It is used in the morning and evening, with desktop and mobile
    support.
-   Tasks are added when needed; daily task entry is not mandatory.
-   Tasks support deadlines longer than one day.
-   Recurring tasks and habits are separate concepts.
-   Calendar is internal; no Google Calendar sync initially.
-   Completed calendar tasks remain visible with different styling.
-   Habits support skipped days.
-   Subtasks are supported.
-   Weekly productivity score only; no daily score.
-   Finance includes income, expenses, budgets, emergency fund, savings
    goals and FI planning.
-   No bank-account or payment-method management initially.
-   Career includes current and previous employment, appraisals, job
    applications and interviews.
-   Learning uses technology/skill proficiency and topic completion; no
    daily targets.
-   Health includes weight, steps, activity and body measurements; no
    water or calorie tracking.
-   Journal includes mood and date-based entries, and remains private.
-   Notifications are in-app only.
-   Overdue tasks appear on the dashboard.
-   Navigation is sidebar on desktop and bottom navigation on mobile.
-   Global search and CSV/JSON export are included.
-   The application is online-first.
-   The stack is Next.js, TypeScript, Tailwind CSS, shadcn/ui, Supabase,
    Recharts, Zod and Vercel.
-   AI weekly analysis and productivity suggestions are a later phase.
-   Public registration is a later phase; the architecture must support
    multiple users from the beginning.

------------------------------------------------------------------------

## 15. Immediate next step

Start with **Phase 1: Foundation**, but first create the initial design
system and dashboard wireframe so the visual direction and navigation
are agreed before building every module.

Do not attempt to implement all modules in one large code-generation
step. Work phase by phase, keep the database migrations
version-controlled, and verify each phase against its completion
criteria.