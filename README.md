# Task Manager Extended

Student ID: **73438**. Optional advanced assignment — Team Project – IT.

- Application: https://valeriia73438.github.io/vistula-task-manager-extended/
- Repository: https://github.com/valeriia73438/vistula-task-manager-extended
- Application metadata: https://valeriia73438.github.io/vistula-task-manager-extended/info.json
- Statistics (after partner PR): https://valeriia73438.github.io/vistula-task-manager-extended/statistics.html

Built from my own basic Task Manager as permitted by the assignment. This is a separate repository; the original project and its `public.tasks` table are unchanged. The account name `valeriia73438` is permitted for this submission, as confirmed by the student.

## Features

- Display, create, edit, complete, reopen, and delete tasks.
- Store task titles, optional descriptions, completion status, and a required category in Supabase.
- Display and create categories; assign and change a task's category.
- Display category names with tasks using the PostgreSQL foreign-key relationship through the REST API.
- Combine category and completion filters. Filtering is performed by the REST API.
- Persist all changes after refreshing. Display useful API errors and allow retrying.
- Paginate REST reads so all matching rows can be loaded.

HTML, CSS, and JavaScript modules; no build step, framework, login, or separate backend.

## Database and relationship

This version uses separate demonstration tables in the existing Supabase project:

| Table | Columns |
| --- | --- |
| `extended_categories` | `id BIGINT` generated identity primary key; `name TEXT NOT NULL UNIQUE` |
| `extended_tasks` | `id BIGINT` generated identity primary key; `title TEXT NOT NULL`; `description TEXT`; `completed BOOLEAN NOT NULL DEFAULT false`; `category_id BIGINT NOT NULL` foreign key |

`extended_tasks.category_id` references `extended_categories.id`: each task belongs to one category, and a category can have many tasks. `ON DELETE RESTRICT` prevents deleting a referenced category. An index supports lookups by `category_id`. The `extended_` prefixes keep these tables separate from the basic assignment.

`database.sql` creates the tables, constraints, index, sample categories University/Work/Personal, RLS policies, and explicit grants. Anonymous visitors can read/add categories and perform CRUD on tasks. The shared demo contains test data only.

## Setup and deployment

1. Run `database.sql` in the SQL Editor of your demonstration Supabase project.
2. Put its Project URL and **public publishable key** (`sb_publishable_...`) in `config.json`. Never commit a secret/service role key or database password.
3. For local development, run `python3 -m http.server 8000` in the repository and visit http://localhost:8000. JavaScript modules and configuration loading require HTTP.
4. In GitHub Pages settings, choose **Deploy from a branch → main → / (root)**.
5. Have the partner submit `statistics.html` through a Pull Request, review and merge it, then verify the published statistics page.

## REST API examples

Requests use `SUPABASE_URL/rest/v1` and the public key in the `apikey` header. The table names below match this project's isolated tables. These POSIX shell examples use `jq` to get actual IDs from responses rather than assuming an ID exists.

```sh
export SUPABASE_URL='YOUR_PROJECT_URL'
export SUPABASE_KEY='YOUR_PUBLIC_PUBLISHABLE_KEY'
api="$SUPABASE_URL/rest/v1"

# Read all categories.
curl -fsS "$api/extended_categories?select=*" -H "apikey: $SUPABASE_KEY"

# Create a test category; capture its real generated ID.
created_category=$(curl -fsS "$api/extended_categories" \
  -H "apikey: $SUPABASE_KEY" -H 'Content-Type: application/json' \
  -H 'Prefer: return=representation' \
  -d '{"name":"REST API example"}')
category_id=$(printf '%s' "$created_category" | jq -er '.[0].id') || exit 1

# Create a task assigned to that category.
created_task=$(curl -fsS "$api/extended_tasks" \
  -H "apikey: $SUPABASE_KEY" -H 'Content-Type: application/json' \
  -H 'Prefer: return=representation' \
  -d "$(jq -nc --argjson id "$category_id" '{title:"Review notes",description:"REST API example",category_id:$id}')")
task_id=$(printf '%s' "$created_task" | jq -er '.[0].id') || exit 1

# Retrieve tasks with category names, combining category and status filters.
curl -fsSG "$api/extended_tasks" -H "apikey: $SUPABASE_KEY" \
  --data-urlencode 'select=*,category:extended_categories(name)' \
  --data-urlencode "category_id=eq.$category_id" \
  --data-urlencode 'completed=eq.false'

# Update a task, including its category.
curl -fsS -X PATCH "$api/extended_tasks?id=eq.$task_id" \
  -H "apikey: $SUPABASE_KEY" -H 'Content-Type: application/json' \
  -H 'Prefer: return=representation' \
  -d "$(jq -nc --argjson id "$category_id" '{title:"Review completed",completed:true,category_id:$id}')"

# Delete only the task created by this example.
curl -fsS -X DELETE "$api/extended_tasks?id=eq.$task_id" \
  -H "apikey: $SUPABASE_KEY" -H 'Prefer: return=representation'
```

The category example creates a new test category. Use a different name on repeated runs. No category-deletion functionality is required by this assignment.

## Team collaboration

- **Outgoing PR — merged:** [Task statistics page — student 73438](https://github.com/73952id/vistula-task-manager-extended/pull/1), authored by `valeriia73438` and merged by `73952id`.
- **Incoming statistics PR — pending:** the partner must add `statistics.html` to **this** repository and include their own student ID (**73952**). Replace this pending entry with the merged PR link.

The old working fork was renamed to [vistula-task-manager-extended-partner-fork](https://github.com/valeriia73438/vistula-task-manager-extended-partner-fork); its history and the outgoing PR were preserved.

For the partner: import `listRows` from `./api.js`. Use `listRows('extended_tasks', 'id,completed,category_id')` and `listRows('extended_categories', 'id,name')`. Show total/completed/incomplete counts, completion percentage (0% for no tasks), every category including zero-task categories, your student ID, and a **Refresh Statistics** button. Fetch data on initial load and on refresh. The main page already links to `statistics.html`. Do not add a copy of the owner's outgoing statistics page directly; the incoming contribution must come from the partner's account through a PR.

## Completion status

The application is published on GitHub Pages from the root of main with HTTPS. Separate Supabase tables, the foreign key, RLS policies and public demo grants are configured. On 6 December 2026, live REST API checks passed for CRUD, relational reads, combined filters, category changes, default completion status and foreign-key rejection. Browser checks on the published website passed for creating a category, task CRUD, editing title/description/category, both completion states, combined filters, persistence after reload, duplicate-category error/recovery, and info.json. Temporary verification tasks were deleted; Group project remains as an example category. API pagination was additionally tested with 1,101 mocked rows.

**Remaining requirement:** the partner must add statistics.html through an incoming PR. The link is already present on the main page; the page will become available after that PR is merged. Add the incoming PR URL above and verify its live statistics before submission. The outgoing statistics PR is already merged. The advanced assignment is not fully complete yet.

## Submission and assessment

After all checks and both PRs are complete, submit only the main application URL in the advanced assignment's Online text submission. Be prepared to independently explain the database, keys, relationship, SQL queries, REST requests, filters, and JavaScript during the individual assessment.
