# Technical decisions

How the system is built, and why. Each decision also says what the alternative was and why it lost.

- [Technologies](#technologies)
- [Architecture](#architecture)
- [Database](#database)
- [API structure](#api-structure)
- [Decisions about rentals](#decisions-about-rentals)
- [Decisions about the data and the API](#decisions-about-the-data-and-the-api)
- [Decisions about the frontend](#decisions-about-the-frontend)
- [Opinions](#opinions)

## Technologies

| Part | Choice | Why | Alternative |
|---|---|---|---|
| Backend | Yii2 2.0.56 on PHP 8.4 | The brief asks for Yii2. PHP 8.4 gets [security fixes until the end of 2028](https://www.php.net/supported-versions.php). | None: the brief decides |
| Database | MySQL 8.4 | The usual partner for Yii2, in its long-term version | PostgreSQL, [see below](#mysql-not-postgresql) |
| Frontend | React 19 with TypeScript | Many developers know React, and TypeScript finds mistakes before anyone runs the app | Vue would work as well, but fewer people know it |
| Styling | Tailwind CSS 4 | All colours have names in one file, so the look can change without touching the pages | Bootstrap gives a look for free, but it is hard to make it your own |
| 3D | three.js with React Three Fiber | A 3D scene is made of React components, like every other part of the app | A ready-made viewer needs less code, but it shows one model and not a whole garage |
| Loading data | TanStack Query | Loading, errors and refreshing work the same way on every page | Own code on each page, which would solve the same problems again and again |
| Tests | Codeception for the API, Playwright for the browser | Codeception comes with Yii2's project template. Playwright can play three people in three browsers. | Clicking through the app by hand, which nobody does after every change |
| Running it | Docker Compose | One command, and the same versions on every computer | Installing PHP, MySQL and Node by hand |

## Architecture

```mermaid
flowchart LR
    browser["React app<br/>in the browser"] -->|"/api/v1, JSON"| controllers
    subgraph api["Yii2 API"]
        controllers["Controllers<br/>who may do what"] --> service["RentalService<br/>the rental rules"]
        service --> models["Models<br/>tables and field rules"]
    end
    models --> db[("MySQL")]
    contract["docs/api.yaml<br/>the API contract"] -.->|"types are made from it"| browser
    contract -.->|"tests compare answers with it"| api
```

The backend is a Yii2 application that only answers with JSON. The frontend is a separate React app that gets everything through it.

| Folder in `backend/` | Its job |
|---|---|
| `controllers/` | Say who may use each action, read the request, send the answer |
| `forms/` | Check search filters and bookings |
| `services/` | Hold the rental rules, all in `RentalService` |
| `models/` | Describe the tables and the rules for single fields |
| `presenters/` | Turn records into JSON, and leave out what a person may not see |

The frontend is split in a similar way. `features/` loads data and sends forms, and `pages/` holds only layout. A page can get a new design without anyone touching how it works. This has already paid off: the design of every page was replaced later, and in the backend only the addresses of the pictures changed.

## Database

```mermaid
erDiagram
    user ||--o{ access_token : "signs in with"
    user ||--o{ rental : "is the client of"
    user ||--o{ rental : "booked"
    user ||--o{ handover : "recorded"
    motorcycle ||--o{ rental : "is booked in"
    rental ||--o{ handover : "has at most two"

    user {
        int id PK
        enum role "admin, agent, client"
        enum status "active, inactive"
        varchar name
        varchar email UK
        varchar phone
        varchar password_hash "empty for walk-in clients"
    }
    access_token {
        int id PK
        int user_id FK
        char token_hash UK "never the token itself"
        datetime expires_at
    }
    motorcycle {
        int id PK
        varchar plate_number UK
        varchar brand
        varchar model
        smallint year
        enum category
        smallint engine_cc
        decimal daily_rate
        int odometer_km "latest reading"
        enum status "in_service, maintenance, retired"
        varchar image_url
        text description
    }
    rental {
        int id PK
        char reference UK "such as R-7K3M9Q"
        int motorcycle_id FK
        int client_id FK
        int created_by FK "client or agent"
        enum status "reserved, active, completed, cancelled"
        date start_date
        date end_date
        decimal daily_rate "copied at booking"
        smallint late_days "set at check-in"
        decimal total_amount
        datetime cancelled_at
    }
    handover {
        int id PK
        int rental_id FK
        enum type "check_out, check_in"
        int recorded_by FK
        datetime recorded_at
        int odometer_km
        tinyint fuel_percent
        varchar notes
    }
```

A rental moves through these steps, and no others:

```mermaid
stateDiagram-v2
    [*] --> reserved : book
    reserved --> active : check-out
    reserved --> cancelled : cancel
    active --> completed : check-in
    completed --> [*]
    cancelled --> [*]
```

The database guards some rules by itself, so a bug in the code can't break them:

- A rental must end after it starts.
- A rental can have only one check-out and one check-in.
- Motorcycles and people that appear in a rental can't be deleted.
- Statuses and roles can only be the values listed above.

Two indexes carry the questions that the app asks all day: which rentals of a motorcycle overlap these dates, and what is due back or overdue.

## API structure

All addresses start with `/api/v1`. The documentation page at http://localhost:8081 shows every operation and lets you try it.

| Area | What it offers | For whom |
|---|---|---|
| Auth | Register, sign in, sign out, own details | Everyone |
| Motorcycles | List with filters and free dates, view one with its booked dates | Everyone |
| | Add, change, retire | Admins |
| Rentals | List, view, book, cancel | Clients for themselves, agents and admins for everyone |
| | Check-out, check-in | Agents and admins |
| Clients | Search, add a walk-in client | Agents and admins |
| Agents | List, view, add, change, activate, deactivate | Admins |
| Dashboard | Out now, due today, overdue, revenue this month | Admins |
| System | The shop's date, time zone and currency, and a health check | Everyone |

- **Each step of a rental is an action**, such as `POST /rentals/{id}/check-out`. Setting the status with a `PATCH` would be shorter, but every step has its own rules, its own data and its own permissions.
- **Every error has the same shape:** a `code`, a `message` and, for wrong input, the problems for each field. A 422 means that some fields are wrong. A 409 means that the request is fine, but a rental rule forbids it.
- **A rental says what can be done with it.** Its `allowed_actions` are the steps that this person can take right now.
- **Lists come in pages** of 20.
- **Money is text**, such as `"45.00"`, because programs read JSON numbers as floating point.

## Decisions about rentals

### Two people can't book the same motorcycle

Every change to a rental first locks the motorcycle's row with `SELECT … FOR UPDATE`, and only then checks the dates. If two people press "Book" at the same moment, the second one waits a few milliseconds, sees the first booking and gets a clear refusal. Locking the whole table would be just as safe, but one booking would then hold up all the others.

Checking without a lock looks fine until two people really are that close. The tests send eight bookings at once, and exactly one succeeds. Without the lock, three of the four tests that send requests at the same moment fail.

In MySQL's default mode, a transaction keeps seeing the data as it was at its first read, so one query in the wrong place would quietly bring double bookings back. These transactions use READ COMMITTED, where every query sees the latest data.

### Nothing is stored that can be worked out

"Overdue" and "rented" are not in the database. A rental is overdue when it is active and its end date has passed. A motorcycle is out when it has an active rental. If we stored them as well, the two could disagree, for example when nobody updates the overdue flag at midnight.

### The price is copied when someone books

The rental keeps the daily rate from the moment of booking. If the rate changes next week, existing rentals keep their price. Amounts are `DECIMAL` in the database and calculated with PHP's exact decimal functions, never with floating point.

An admin can also change the rate while a client is looking at the price. So the app sends the total that was on the screen, and the API refuses the booking if it costs something else by now. The client then sees the new price first.

### Rental days work like hotel nights

A rental from the 1st to the 5th is four days, and the motorcycle can go out again on the 5th. Two rentals overlap when each one starts before the other ends. That one comparison covers every case. Counting both days would need an extra rule for a return and a new rental on the same day.

### "Today" is the shop's date

Servers usually run in UTC. In Manila that would make "today" wrong until 8 in the morning, and bookings, due dates and late days with it. One class, `Clock`, knows the shop's time zone, and all code asks it for the date. Tests can also stop this clock.

### Check-out and check-in have their own table

Both record the same things: who, when, odometer, fuel and notes. One `handover` table with a type avoids ten nearly identical columns on the rental.

### A wrong odometer reading can be corrected

A reading can't be lower than the last one. If someone types 120,000 instead of 12,000, that rule would refuse every later check-out and check-in of that motorcycle. So the next reading is compared with the one on the motorcycle, and an admin can correct it there. The check-out itself keeps what was typed, so the history stays honest.

## Decisions about the data and the API

### An API and a separate frontend, not Yii2 pages

The brief asks for API actions and leaves the frontend open. An API also means a mobile app could use the same backend later. The price is a second project to build and run, which Docker hides.

### MySQL, not PostgreSQL

MySQL is the usual partner for Yii2, and most people who run this project will know it. PostgreSQL can block overlapping bookings with a built-in rule. In MySQL the application does that itself, with the lock described above.

### The API contract comes first, and the tests check it

`docs/api.yaml` describes every request and answer. The frontend's TypeScript types are made from it, so a mismatch shows up when the code is checked, not when someone clicks. The generator needs TypeScript 5, which is why the frontend doesn't use version 7 yet.

Documentation written after the code is out of date sooner or later. Here every answer in the API tests is compared with the contract, and a field that the contract doesn't know fails the test. One test goes through all fields and filters in the contract and sends odd values to each of them. Whatever it sends, the answer must be one that the contract promises.

### One table for all people

Admins, agents and clients all sign in the same way and have the same details, so they share a `user` table with a role. Separate tables would repeat the sign-in code three times. If agents later need fields of their own, those can go in an extra table.

### Three fixed roles, without Yii's role tables

Each controller lists who may use each of its actions, and Yii's own access filter checks it. An action that isn't on the list is closed to everyone. Yii can also keep roles and permissions in the database (RBAC), which pays off when they change while the app runs. Three roles that are part of the design don't need that.

A client who asks for someone else's rental gets a 404, not a 403. The answer doesn't even say that the rental exists.

### Sign-in tokens that can be taken back

Signing in gives a random token that works for seven days. The database only keeps a hash of it, so nobody can sign in with a stolen copy of the database.

A signed token (JWT) would save one query per request, but it works until it expires, whatever happens in between. Here a new password or a deactivated account deletes the tokens, and the very next request is refused.

The browser keeps the token in its local storage. A cookie that scripts can't read is safer if someone sneaks a script into the page, but cookies need their own protection against requests from other sites. Instead, the web server tells the browser to run only the app's own scripts.

### Nothing is deleted

Motorcycles are retired and agents are deactivated. Past rentals keep pointing at real records, so the history and the revenue stay correct.

### Demo data counts its dates from today

Fixed dates would make every rental overdue a week later. The demo data says "three days ago" or "tomorrow" instead, so the app looks current whenever it is loaded.

## Decisions about the frontend

### The frontend repeats no rules

The API decides what is valid and what someone may do. The app shows the API's messages next to the fields, and builds its buttons from `allowed_actions`. Checking in the browser as well would save a request now and then, but two copies of the same rules never stay the same for long.

### Edit forms send only what changed

An agent can record an odometer reading while an admin has the same motorcycle open in a form. If the form sent every field, it would write the old reading back. So it sends only the fields that the admin changed. The alternative is to refuse the admin's changes with "someone else edited this", even when the two have nothing to do with each other.

### The address holds the filters

The dates, search words and page number of a list are part of its address. A link to a filtered list can be shared, and the back button works. Keeping them in the page's memory is a little less code, but they are gone after a reload.

### The garage in 3D is only a picture

The motorcycle list and the page of one motorcycle show a garage in 3D, and people can turn the motorcycles in it. Nobody needs it to use the app: everything in it is also there as text and normal controls.

The 3D files are some megabytes, so everybody first sees a still picture of the garage. Its lamps already show what is free. The 3D garage loads behind the picture and takes its place when it is complete. People without a graphics card, people who want less motion and people who save data keep the picture, and their browser loads no 3D files. The price for this is that the pictures have to be taken again when the garage gets a new look.

The picture and the 3D garage take every size from one file, in metres, so each motorcycle stands in the same place in both. With two sets of numbers, everything would jump when the 3D garage takes over.

A phone is too narrow for the whole row. It shows six small places without 3D, so people still see all types at once. One big motorcycle at a time looks better, but it hides the other five.

All light in the garage is painted. The app calculates how much of each lamp's light reaches the wall and the floor, and paints it there as soft pictures. Real lamps with real shadows looked only a little better, and the page stood still for ten seconds while the graphics card prepared them. Now the longest pause is less than a second, and it comes while people still see the picture.

The two pages share one garage. So nothing loads twice, and the camera can drive on from the list to a motorcycle. All other pages show the same garage with normal pictures: a photo under a lamp, an empty place, or the closed door. So the pages that agents use next to a motorcycle load no 3D files.

### 3D shows the type, and a photo shows the model

We found no free 3D models of all 15 motorcycles, and a wrong one would promise something that the client doesn't get. So the 3D models stand for the six types, and real photos show the models. The photos come from Wikimedia Commons, and their background was removed. They show the same models, but not the shop's own motorcycles, so the app says so. A page in the app names everyone who made a photo or a 3D model.

### A lamp never stands alone

The design has one rule: a lamp that is on means that people can use something. So a lamp goes off when nothing is free on someone's dates, and an empty page, such as one for a wrong address, shows a dark place. On the dashboard, the place of a motorcycle is dark while a client has it. But some people can't tell the colours apart, and others hear the page instead of seeing it. So every lamp has words next to it, such as "2 free" or "2 days overdue". Lamps alone would look calmer, but they would leave these people out.

### Nobody waits for a movement

When someone signs in, the garage door opens over the next page. That page is already there, and it can be used while the door still moves. People who want less motion see the end of every movement at once. The movements use what browsers can do by themselves. A library would save some code, but everyone would have to load it.

One movement of the browser had to go, its own transition between two pages. Together with the opening door, it crashed WebKit, the engine of Safari. Now the form fades out first, and then the door goes up.

### The pages fit very big and very low windows

On a screen that is 3440 px wide, a page that is made for a laptop looks small and lost. So in a window wider than 1920 px, all letters, pictures and spaces grow with the window, up to a quarter. Longer rows would fill such a screen as well, but long lines are hard to read, and nobody can compare ten motorcycles at one look.

First this was one step at 2400 px. But zooming in gives a page a smaller window, so the first zoom step made everything smaller instead of bigger. Without a step, that can't happen.

A laptop has the opposite problem, because its window is low. There, the pictures of the motorcycles get smaller. So people see what is free, or what happens next with a rental, without scrolling.

### Tests where a mistake would hurt

The backend tests go through the whole API, from the address to a real MySQL database, because a pretend database would never show a locking problem. In the browser, one long test plays the whole story with a client, an agent and an admin. The others open the pages of each role on a phone, a tablet and a desktop screen, and check for errors, sideways scrolling and accessibility problems. A few take a picture of the garage and measure which lamps are on and how easy the names on the wall are to read, because no other check looks into a picture. Others measure where things stand, such as whether each price is right below its lamp. A page can work without any error and still have things in the wrong place, and people see that at once.

The browser tests run in Edge or Chrome, because one of them is already on most computers. The pages were also tried in Firefox and in WebKit, the engine of Safari, but not on a real iPhone or Mac.

To see whether the tests notice anything, 56 rules were broken on purpose, one at a time. The tests noticed 53. Two of the other three now have their own test, and the last one was a condition that did nothing, so it is gone.

## Opinions

- **Yii2 was a good fit.** Its REST controllers, token sign-in, access filter and migrations did most of the routine work. Its weak side is that models are filled from plain arrays, so PHP can't check the types. PHPStan and the tests make up for that.
- **The hard part of a rental system is time, not screens.** Overlapping dates, time zones, late returns and two people acting at once are easy to get almost right. Those rules have the most thorough tests.
- **One server and one database are enough for one shop.** Queues, caches and separate services would add work without solving a problem that the shop has.

Before real customers use it, I would add these, in this order:

1. HTTPS, backups and new passwords in `.env`
2. A limit on failed sign-ins
3. Email: confirm an address, reset a forgotten password, and let walk-in clients open an online account
4. Sessions that renew themselves. Now everyone signs in again after seven days, and a form that is open at that moment has to be filled in again.
5. Photo upload, instead of a link to a picture
6. A driving licence check at check-out
7. Deposits and online payment
