# Motorcycle Rental Management System

A web app for a motorcycle rental shop. Clients browse and book, agents check motorcycles out and in, and admins manage the motorcycles, the rentals and the agents.

- **Backend:** Yii2 (PHP 8.4) as a JSON API, with MySQL 8.4
- **Frontend:** React and TypeScript, built with Vite and Tailwind CSS, with a garage in 3D

![The list of motorcycles: a dark garage with six places, one for each type. Five have their lamp on. No adventure motorcycle is free, so the lamp there is off.](docs/images/list.jpg)

The shop is a garage at night, and the design follows one rule: a lamp that is on means that people can use something. In this picture, no adventure motorcycle is free for the whole week, so its lamp is off.

| Clients book | Agents work on a phone | Admins see the whole garage |
|---|---|---|
| ![One motorcycle under its lamp, with the dates, the price and a button to book it](docs/images/motorcycle.jpg) | ![Three phone screens: the list of motorcycles, the motorcycles that come back, and the odometer and fuel gauge of a check-out](docs/images/phone.jpg) | ![The dashboard: today's numbers, and every motorcycle in its place. The place of an overdue one is empty and glows red.](docs/images/dashboard.jpg) |

## Run it

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/) and nothing else. Run these commands in the project's folder. On Windows, use PowerShell or Git Bash.

1. Copy the settings file:

   ```
   cp .env.example .env
   ```

2. Start everything:

   ```
   docker compose up --build
   ```

   The first start takes a few minutes, because it does the whole setup: it installs the PHP and JavaScript packages, creates the database and its tables, and loads the demo data. It is ready when the log shows that the `web` container has started.

3. Open the app:

   | What | Address |
   |---|---|
   | The app | http://localhost:3000 |
   | API documentation, where you can try every request | http://localhost:8081 |

The motorcycles in the garage turn once when they have loaded. If they stand still, the browser shows only a picture of the garage: it does so on a computer without a graphics card, or when animations are switched off in the settings of Windows or macOS.

To stop, press Ctrl+C. To also delete the data, run `docker compose down -v`.

**Settings.** `.env` holds the database name and passwords, the ports, the shop's time zone and the currency. The values work as they are. If a port is already in use on your computer, change it there. The API documentation page has a field for the API's port, in case you change that one.

## Demo accounts

Everyone uses the password `demo-1234`.

| Role | Email |
|---|---|
| Admin | admin@example.com |
| Agent | marco@example.com, lena@example.com |
| Client | daniel@example.com, priya@example.com |

The third client, Tom Becker, is a walk-in. Agents book for walk-in clients, who have no online account.

**The whole story in five steps:**

1. As Daniel, choose dates that start today and book a motorcycle.
2. In a private window, sign in as Marco. The rental is under "Ready to leave". Check it out.
3. Still as Marco, check it in again. The rental now shows what Daniel has to pay.
4. As Daniel, open the rental and see what was recorded.
5. As the admin, find the rental and its price on the dashboard and in the list.

## What the brief asks for

| The brief | In the app | In the API |
|---|---|---|
| **Admin panel:** Motorcycle Management | Motorcycles, `/admin/motorcycles` | `GET` and `POST /motorcycles`, `GET` and `PATCH /motorcycles/{id}` |
| **Admin panel:** Rental Management | Dashboard, `/admin`, and Rentals, `/rentals` | `GET /dashboard/summary`, `GET` and `POST /rentals`, `GET /rentals/{id}`, `POST /rentals/{id}/cancel` |
| **Admin panel:** Agent Management | Agents, `/admin/agents` | `GET` and `POST /agents`, `GET` and `PATCH /agents/{id}`, `POST /agents/{id}/activate` and `/deactivate` |
| **Client and agent panel:** Motorcycle Listings | Motorcycles, `/`, and each motorcycle, `/motorcycles/2` | `GET /motorcycles?from=…&to=…`, `GET /motorcycles/{id}` |
| **Client and agent panel:** Rental Management | Rentals, `/rentals`, and booking on a motorcycle's page | `GET` and `POST /rentals`, `POST /rentals/{id}/cancel`, `GET` and `POST /clients` |
| **Client and agent panel:** Check-In and Check-Out | Check-out and check-in, `/desk`. Clients see the records on their rental. | `POST /rentals/{id}/check-out` and `/check-in` |
| **Backend** in Yii2 only | | `backend/` |
| **API actions** | http://localhost:8081 | 25 operations, described in [docs/api.yaml](docs/api.yaml) |
| **Responsive** frontend | Every page is tested at 375, 768 and 1280 px, and was looked at on screens up to 3440 px | |

The check-out is when the motorcycle leaves with the client, and the check-in is when it comes back.

## Useful commands

| What | Command |
|---|---|
| Load fresh demo data, with dates counted from today | `docker compose exec api php yii seed/reset` |
| Run the backend tests | `docker compose exec api composer test` |
| Check the backend's code style and types | `docker compose exec api composer lint` |
| Work on the frontend with live reload (needs Node 24) | `docker compose up -d api docs`, then `npm ci` and `npm run dev` in `frontend/` |
| Run the end-to-end tests while the app is running (needs Node 24, and Edge on Windows or Chrome elsewhere) | `npm ci` and `npm run test:e2e` in `frontend/` |

## Where things are

| Folder | What is in it |
|---|---|
| `backend/services/` | The rental rules, in one class |
| `backend/controllers/` | Reading requests and sending answers |
| `backend/tests/` | Tests for the rules, the API, and people who act at the same moment |
| `frontend/src/features/` | Loading data and sending forms |
| `frontend/src/pages/` | The screens |
| `frontend/src/components/` | The shared parts of the screens, and the garage in 3D |
| `frontend/e2e/` | The rental story and every page, in a real browser |

## More

- [Technical decisions](docs/technical-decisions.md): the technologies, the architecture, the database, the API, and why they are the way they are
- [Design direction](docs/design/direction.md): the idea behind the look, on one page
